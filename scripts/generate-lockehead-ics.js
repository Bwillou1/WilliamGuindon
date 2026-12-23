#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const HISTORY_FILE = path.join(ROOT, 'data', 'locke-head-history.json');
const ALERT_FILE = path.join(ROOT, 'data', 'locke-head-alert.json');
const ICS_FILE = path.join(ROOT, 'veille-locke-head.ics');

function isRedLevel(level, color) {
  if (color === 'red') return true;
  const s = String(level || '').toUpperCase();
  return s === 'ROUGE' || s === 'SURVEILLANCE_RENFORCEE' || s === 'SURVEILLANCE_OBSERVATION_SOL';
}

function isDowngradeTransition(transition) {
  const s = String(transition || '').toUpperCase();
  return s === 'BAISSE_ROUGE_VERS_JAUNE' || s === 'RETOUR_VERT' || s === 'DESCALADE';
}

/**
 * Parse "2026-12-15 01:00 HNE" or "2026-12-24T00:00" into { y, m, d, hh, mm, key, icsLocal }
 */
function parseLocalSlot(raw) {
  if (!raw) return null;
  const m = String(raw).match(/(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/);
  if (!m) return null;
  const [, y, mo, d, hh, mm] = m;
  return {
    y,
    mo,
    d,
    hh,
    mm,
    key: `${y}-${mo}-${d} ${hh}:${mm}`,
    uidPart: `${y}${mo}${d}-${hh}${mm}`,
    icsLocal: `${y}${mo}${d}T${hh}${mm}00`
  };
}

function addHoursToLocalSlot(slot, hours) {
  // Approximate wall-clock addition in UTC then format back (safe for 2h duration on TZID=America/Toronto)
  const dt = new Date(Date.UTC(
    Number(slot.y),
    Number(slot.mo) - 1,
    Number(slot.d),
    Number(slot.hh),
    Number(slot.mm),
    0
  ));
  dt.setUTCHours(dt.getUTCHours() + hours);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00`;
}

function toIcsUtc(isoOrDate) {
  const dt = isoOrDate ? new Date(isoOrDate) : new Date();
  const valid = Number.isNaN(dt.getTime()) ? new Date() : dt;
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${valid.getUTCFullYear()}${pad(valid.getUTCMonth() + 1)}${pad(valid.getUTCDate())}T` +
    `${pad(valid.getUTCHours())}${pad(valid.getUTCMinutes())}${pad(valid.getUTCSeconds())}Z`
  );
}

function escapeIcsText(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function foldIcsLine(line) {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;
  const parts = [];
  let offset = 0;
  let first = true;
  while (offset < bytes.length) {
    const limit = first ? 75 : 74;
    let end = Math.min(offset + limit, bytes.length);
    // Avoid splitting inside a multi-byte UTF-8 character
    while (end > offset && end < bytes.length && (bytes[end] & 0xc0) === 0x80) {
      end--;
    }
    if (end === offset) end = Math.min(offset + limit, bytes.length);
    const chunk = bytes.slice(offset, end).toString('utf8');
    parts.push(first ? chunk : ` ${chunk}`);
    offset = end;
    first = false;
  }
  return parts.join('\r\n');
}

function generateLockeheadIcs() {
  const history = fs.existsSync(HISTORY_FILE)
    ? JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'))
    : { events: [] };
  const alert = fs.existsSync(ALERT_FILE)
    ? JSON.parse(fs.readFileSync(ALERT_FILE, 'utf8'))
    : null;

  const slotMap = new Map();

  const events = Array.isArray(history.events) ? history.events : [];
  for (const ev of events) {
    const slot = parseLocalSlot(ev.target_local);
    if (!slot) continue;
    const red = isRedLevel(ev.level, ev.color);
    const existing = slotMap.get(slot.key);

    if (red) {
      slotMap.set(slot.key, {
        slot,
        status: 'CONFIRMED',
        sequence: existing ? existing.sequence + 1 : 0,
        event: ev
      });
    } else if (existing && isDowngradeTransition(ev.transition)) {
      slotMap.set(slot.key, {
        slot,
        status: 'CANCELLED',
        sequence: existing.sequence + 1,
        event: {
          ...existing.event,
          ...ev,
          summary: ev.summary || 'Alerte ROUGE levée / rétrogradée lors de la mise à jour.'
        }
      });
    }
  }

  // Also check current live alert.json if it has a ROUGE highest_alert or downgraded the latest slot
  if (alert && alert.highest_alert && alert.highest_alert.time) {
    const slot = parseLocalSlot(alert.highest_alert.time);
    if (slot) {
      const ha = alert.highest_alert;
      const red = isRedLevel(ha.level, null);
      const existing = slotMap.get(slot.key);
      if (red) {
        const syntheticEv = {
          generated_utc: alert.updated_at || new Date().toISOString(),
          generated_local: alert.updated_at || '',
          target_local: `${slot.key} HNE/HAE`,
          level: ha.level,
          color: 'red',
          transition: 'MISE_A_JOUR_LIVE',
          summary: ha.reason || 'Alerte ROUGE en cours.',
          precip_1h_median_mm: ha.precip_1h ?? null,
          temp_air_c: ha.temp_c ?? null,
          cehq_046502_m: null,
          calm_return_local: alert.calm_return_local || alert.fin_vigilance_estimee || null
        };
        const changed = !existing || existing.event.generated_utc !== syntheticEv.generated_utc;
        slotMap.set(slot.key, {
          slot,
          status: 'CONFIRMED',
          sequence: existing ? (changed ? existing.sequence + 1 : existing.sequence) : 0,
          event: existing ? { ...existing.event, ...syntheticEv } : syntheticEv
        });
      } else if (existing && existing.status === 'CONFIRMED') {
        slotMap.set(slot.key, {
          slot,
          status: 'CANCELLED',
          sequence: existing.sequence + 1,
          event: {
            ...existing.event,
            generated_utc: alert.updated_at || existing.event.generated_utc,
            summary: ha.reason || 'Alerte ROUGE rétrogradée.'
          }
        });
      }
    }
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//William Guindon//Veille Locke Head//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Veille Locke Head (Alertes ROUGE)',
    'X-WR-CALDESC:Alertes ROUGE uniquement — Indicateur citoyen exploratoire de bonne foi pour le ruisseau Locke Head / boul. Céloron (Blainville). Se met à jour et efface automatiquement si la prévision change.',
    'X-WR-TIMEZONE:America/Toronto',
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    'X-PUBLISHED-TTL:PT1H',
    'BEGIN:VTIMEZONE',
    'TZID:America/Toronto',
    'X-LIC-LOCATION:America/Toronto',
    'BEGIN:DAYLIGHT',
    'TZOFFSETFROM:-0500',
    'TZOFFSETTO:-0400',
    'TZNAME:EDT',
    'DTSTART:19700308T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU',
    'END:DAYLIGHT',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:-0400',
    'TZOFFSETTO:-0500',
    'TZNAME:EST',
    'DTSTART:19701101T020000',
    'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU',
    'END:STANDARD',
    'END:VTIMEZONE'
  ];

  const entries = Array.from(slotMap.values()).sort((a, b) =>
    a.slot.key.localeCompare(b.slot.key)
  );

  for (const item of entries) {
    const { slot, status, sequence, event: ev } = item;
    const endSlot = parseLocalSlot(ev.calm_return_local || ev.fin_vigilance_estimee);
    const dtEndLocal =
      endSlot && endSlot.icsLocal > slot.icsLocal
        ? endSlot.icsLocal
        : addHoursToLocalSlot(slot, 2);

    const stamp = toIcsUtc(ev.generated_utc);
    const rainText = ev.precip_1h_median_mm != null ? `${ev.precip_1h_median_mm} mm/h` : 'n/d';
    const tempText = ev.temp_air_c != null ? `${ev.temp_air_c} °C` : 'n/d';
    const cehqText = ev.cehq_046502_m != null ? `${ev.cehq_046502_m} m` : 'n/d';

    const descParts = [
      status === 'CANCELLED'
        ? 'STATUT : ALERTE ROUGE ANNULÉE / RÉTROGRADÉE'
        : `STATUT : ALERTE ROUGE (${ev.level || 'SURVEILLANCE_RENFORCEE'})`,
      `Heure estimée du pic : ${ev.target_local || slot.key}`,
      ev.calm_return_local || ev.fin_vigilance_estimee
        ? `Retour au calme estimé : ${ev.calm_return_local || ev.fin_vigilance_estimee}`
        : 'Fenêtre indicative de surveillance : +2 h (décroissance ~T+3 h)',
      `Dernière mise à jour : ${ev.generated_local || ev.generated_utc || 'n/d'}`,
      `Données : Pluie 1 h médiane ${rainText} | Air ${tempText} | CEHQ 046502 ${cehqText}`,
      `Détails : ${ev.summary || 'Seuil exploratoire rouge atteint.'}`,
      'Page de suivi en direct : https://williamguindon.me/veille-locke-head.html',
      '',
      'AVERTISSEMENT DE BONNE FOI ET SÉCURITÉ : Outil citoyen exploratoire compilé de bonne foi à partir de modèles météorologiques ouverts (Open-Meteo) et de la station hydrométrique publique CEHQ 046502. Les estimations peuvent être imprécises, changer ou être annulées à tout moment. Ceci ne constitue ni une alerte gouvernementale, ni la preuve d\'un déversement, ni une incitation à se déplacer. Tout déplacement se fait à vos propres risques : restez strictement sur la voie publique, ne pénétrez jamais sur un terrain privé et faites preuve de grande prudence (glace, crue, circulation).'
    ];

    const summary =
      status === 'CANCELLED'
        ? `[ANNULÉ] Veille Locke Head (${slot.hh}h${slot.mm})`
        : `[ROUGE] Veille Locke Head — Pic estimé ${slot.hh}h${slot.mm}`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:lockehead-red-${slot.uidPart}@williamguindon.me`,
      `DTSTAMP:${stamp}`,
      `LAST-MODIFIED:${stamp}`,
      `SEQUENCE:${sequence}`,
      `STATUS:${status}`,
      `DTSTART;TZID=America/Toronto:${slot.icsLocal}`,
      `DTEND;TZID=America/Toronto:${dtEndLocal}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `LOCATION:${escapeIcsText('Ruisseau Locke Head / boul. Céloron, Blainville, QC (voie publique uniquement)')}`,
      'URL:https://williamguindon.me/veille-locke-head.html',
      'CATEGORIES:VEILLE-LOCKE-HEAD,ALERTE-ROUGE',
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  const content = lines.map(foldIcsLine).join('\r\n') + '\r\n';
  fs.writeFileSync(ICS_FILE, content, 'utf8');
  return { count: entries.length, file: ICS_FILE };
}

if (require.main === module) {
  const res = generateLockeheadIcs();
  console.log(`veille-locke-head.ics généré (${res.count} événement(s) ROUGE).`);
}

module.exports = { generateLockeheadIcs };
