#!/usr/bin/env node
'use strict';

/**
 * Veille hydro-météorologique opérationnelle — Ruisseau Locke Head / boul. Céloron (Blainville, QC)
 * Point d'observation : 45.6786, -73.8634
 *
 * Implémente la grille de calibrage de la Section 4 :
 * - Mode sol : GELE (temp_c <= 2), SATURE (precip_7d >= 15), SEC (sinon)
 * - Seuils ROUGE (double panache beige+noir) et JAUNE (vase noire seule)
 * - Filtres recommandés : rh_pct >= 85 %, durée >= 1 h (ROUGE) / >= 2 h (JAUNE)
 * - Fenêtres d'intervention terrain (T+15 min à T+3 h)
 */

const fs = require('node:fs');
const path = require('node:path');

const LAT = 45.6786;
const LON = -73.8634;
const TIMEZONE = 'America/Toronto';
const STATE_FILE = path.join(__dirname, '..', 'data', 'locke-head-alert.json');
const HISTORY_FILE = path.join(__dirname, '..', 'data', 'locke-head-history.json');
const RSS_FILE = path.join(__dirname, '..', 'veille-locke-head.xml');

const OPEN_METEO_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
  `&hourly=precipitation,temperature_2m,relative_humidity_2m` +
  `&past_days=7&forecast_days=2&timezone=${encodeURIComponent(TIMEZONE)}`;

function sumWindow(arr, endIdxExclusive, length) {
  const start = Math.max(0, endIdxExclusive - length);
  let total = 0;
  for (let i = start; i < endIdxExclusive; i++) {
    const v = Number(arr[i]);
    if (Number.isFinite(v)) total += v;
  }
  return Math.round(total * 100) / 100;
}

function classifyHour(hourly, idx) {
  const precip1h = Number(hourly.precipitation[idx]) || 0;
  const tempC = Number(hourly.temperature_2m[idx]);
  const rhPct = Number(hourly.relative_humidity_2m[idx]);

  // Cumuls glissants incluant l'heure en cours pour 24h/3d, et hors heure en cours pour le mode sol 7j
  const precip24h = sumWindow(hourly.precipitation, idx + 1, 24);
  const precip3d = sumWindow(hourly.precipitation, idx + 1, 72);
  const precip7dBefore = sumWindow(hourly.precipitation, idx, 168);
  const precip7d = sumWindow(hourly.precipitation, idx + 1, 168);

  let soilMode = 'SEC';
  if (tempC <= 2) {
    soilMode = 'GELE';
  } else if (precip7dBefore >= 15) {
    soilMode = 'SATURE';
  }

  let rawLevel = 'AUCUNE';
  let reason = 'Conditions sous les seuils';

  if (tempC <= 0) {
    rawLevel = 'AUCUNE';
    reason = 'Température <= 0 °C (précipitation solide/verglaçante)';
  } else if (precip1h >= 6.8 && precip24h >= 15) {
    rawLevel = 'ROUGE';
    reason = 'Sec été : precip_1h >= 6.8 mm ET precip_24h >= 15 mm (double panache beige+noir)';
  } else if (precip1h >= 5.0 && precip24h >= 13) {
    rawLevel = 'ROUGE';
    reason = 'Saturé été/automne : precip_1h >= 5.0 mm ET precip_24h >= 13 mm (double panache)';
  } else if (precip1h >= 3.9 && precip3d >= 20) {
    rawLevel = 'ROUGE';
    reason = 'Gelé hiver (T > 0 °C) : precip_1h >= 3.9 mm ET precip_3d >= 20 mm (double panache)';
  } else if (precip1h >= 2.4 && precip24h >= 5) {
    rawLevel = 'JAUNE';
    reason = 'Sec : precip_1h >= 2.4 mm ET precip_24h >= 5 mm (vase noire seule)';
  } else if (precip1h >= 1.8 && precip7d >= 15) {
    rawLevel = 'JAUNE';
    reason = 'Saturé : precip_1h >= 1.8 mm ET precip_7d >= 15 mm (vase noire seule)';
  } else if (precip1h >= 1.4 && precip3d >= 10) {
    rawLevel = 'JAUNE';
    reason = 'Gelé (T > 0 °C) : precip_1h >= 1.4 mm ET precip_3d >= 10 mm (vase noire seule)';
  }

  const rhOk = Number.isFinite(rhPct) ? rhPct >= 85 : true;
  if (rawLevel !== 'AUCUNE' && !rhOk) {
    rawLevel = 'AUCUNE';
    reason = `Filtré : humidité relative ${rhPct}% < 85%`;
  }

  return {
    time: hourly.time[idx],
    precip_1h: precip1h,
    precip_24h: precip24h,
    precip_3d: precip3d,
    precip_7d: precip7d,
    temp_c: tempC,
    rh_pct: rhPct,
    soil_mode: soilMode,
    level: rawLevel,
    reason
  };
}

function applyDurationFilter(records) {
  // ROUGE : >= 1h au seuil ; JAUNE : >= 2h consécutives au-dessus du seuil jaune
  return records.map((rec, i) => {
    if (rec.level === 'JAUNE') {
      const prevYellow = i > 0 && (records[i - 1].level === 'JAUNE' || records[i - 1].level === 'ROUGE');
      const nextYellow = i + 1 < records.length && (records[i + 1].level === 'JAUNE' || records[i + 1].level === 'ROUGE');
      if (!prevYellow && !nextYellow) {
        return {
          ...rec,
          level: 'AUCUNE',
          reason: `JAUNE isolée (< 2 h consécutives) : ${rec.reason}`
        };
      }
    }
    return rec;
  });
}

function getCurrentLocalHourIso(timezone) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false
  }).formatToParts(now);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hr = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hr}:00`;
}

async function sendWebhookIfConfigured(summary) {
  const url = process.env.LOCKE_HEAD_WEBHOOK_URL;
  if (!url) return false;
  const text =
    `[${summary.highest_alert.level}] Veille Locke Head / boul. Céloron (${LAT}, ${LON})\n` +
    `Heure pic : ${summary.highest_alert.time}\n` +
    `Pluie 1h : ${summary.highest_alert.precip_1h} mm | 24h : ${summary.highest_alert.precip_24h} mm | 3j : ${summary.highest_alert.precip_3d} mm | 7j : ${summary.highest_alert.precip_7d} mm\n` +
    `Temp : ${summary.highest_alert.temp_c} °C | HR : ${summary.highest_alert.rh_pct}% | Sol : ${summary.highest_alert.soil_mode}\n` +
    `Motif : ${summary.highest_alert.reason}\n` +
    `Fenêtre terrain : T+15 min à T+3 h (prélèvements T+30 min pic beige, T+90 min pic noir, T+3 h décroissance).`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content: text, text, title: `Alerte ${summary.highest_alert.level} — Locke Head` })
  });
  if (!res.ok) {
    throw new Error(`Webhook HTTP ${res.status}`);
  }
  return true;
}

async function main() {
  const res = await fetch(OPEN_METEO_URL);
  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }
  const data = await res.json();
  const hourly = data && data.hourly;
  if (!hourly || !Array.isArray(hourly.time)) {
    throw new Error('Réponse Open-Meteo invalide');
  }

  const rawEvaluated = hourly.time.map((_, idx) => classifyHour(hourly, idx));
  const evaluated = applyDurationFilter(rawEvaluated);

  const nowIso = getCurrentLocalHourIso(TIMEZONE);
  let nowIdx = evaluated.findIndex((r) => r.time >= nowIso);
  if (nowIdx === -1) nowIdx = evaluated.length - 1;

  const current = evaluated[nowIdx];
  const next24h = evaluated.slice(nowIdx, nowIdx + 24);
  const alerts24h = next24h.filter((r) => r.level === 'ROUGE' || r.level === 'JAUNE');
  const redAlerts = alerts24h.filter((r) => r.level === 'ROUGE');
  const highestAlert = redAlerts[0] || alerts24h[0] || null;

  const prevState = fs.existsSync(STATE_FILE)
    ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))
    : {};

  const alertKey = highestAlert ? `${highestAlert.level}:${highestAlert.time}` : null;
  const isNewAlert = Boolean(highestAlert && prevState.last_alert_key !== alertKey);

  const output = {
    updated_at: new Date().toISOString(),
    location: {
      name: 'Ruisseau Locke Head / boul. Céloron (Blainville, QC)',
      lat: LAT,
      lon: LON,
      timezone: TIMEZONE
    },
    current_hour: current,
    next_24h_alert_count: alerts24h.length,
    highest_alert: highestAlert,
    is_new_alert: isNewAlert,
    last_alert_key: alertKey || prevState.last_alert_key || null,
    intervention_window_note:
      'T+15 min à T+3 h (prélèvements recommandés : T+30 min pic beige, T+90 min pic noir, T+3 h décroissance).'
  };

  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');

  if (isNewAlert && highestAlert) {
    try {
      const history = fs.existsSync(HISTORY_FILE)
        ? JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'))
        : { schema_version: '1.0', events: [] };
      if (!Array.isArray(history.events)) history.events = [];

      const prevEv = history.events[history.events.length - 1];
      let transition = 'NOUVELLE_ALERTE';
      if (prevEv) {
        if (highestAlert.level === 'ROUGE' && prevEv.color !== 'red') transition = 'HAUSSE_ROUGE';
        else if (highestAlert.level === 'ROUGE') transition = 'MAINTIEN_ROUGE';
        else if (highestAlert.level === 'JAUNE' && prevEv.color === 'red') transition = 'BAISSE_ROUGE_VERS_JAUNE';
        else transition = 'MAINTIEN';
      }

      const newEvent = {
        generated_utc: output.updated_at,
        generated_local: `${current.time.replace('T', ' ')} HNE`,
        target_local: `${highestAlert.time.replace('T', ' ')} HNE`,
        level: highestAlert.level === 'ROUGE' ? 'SURVEILLANCE_RENFORCEE' : 'SURVEILLANCE_METEO',
        color: highestAlert.level === 'ROUGE' ? 'red' : 'yellow',
        transition,
        summary: highestAlert.reason,
        precip_1h_median_mm: highestAlert.precip_1h,
        precip_1h_range_mm: [highestAlert.precip_1h, highestAlert.precip_1h],
        temp_air_c: highestAlert.temp_c,
        temp_soil_c: null,
        rh_pct: highestAlert.rh_pct,
        cehq_046502_m: null,
        eccc_02oa003_m3s: null,
        models: {
          open_meteo_consensus: {
            vote: highestAlert.level === 'ROUGE' ? 'ROUGE_EXPLORATOIRE' : 'JAUNE_EXPLORATOIRE',
            h1: highestAlert.precip_1h,
            h24: highestAlert.precip_24h,
            h72: highestAlert.precip_3d
          }
        }
      };

      const dup = history.events.some(
        (e) => e.target_local === newEvent.target_local && e.level === newEvent.level
      );
      if (!dup) {
        history.events.push(newEvent);
        fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2) + '\n', 'utf8');

        // Régénérer le flux RSS dédié veille-locke-head.xml
        const escXml = (s) =>
          String(s ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        const rssItems = history.events
          .slice()
          .reverse()
          .map((ev) => {
            const title = `[${ev.level}] ${ev.transition} — Cible ${ev.target_local} (CEHQ ${ev.cehq_046502_m || 'n/d'} m)`;
            const desc = `${ev.summary} | Précip 1h: ${ev.precip_1h_median_mm} mm/h | Temp air: ${ev.temp_air_c} °C | Généré: ${ev.generated_local}.`;
            const pub = new Date(ev.generated_utc).toUTCString();
            const guid = `https://williamguindon.me/veille-locke-head.html#${ev.generated_utc}`;
            return [
              '    <item>',
              `      <title>${escXml(title)}</title>`,
              '      <link>https://williamguindon.me/veille-locke-head.html</link>',
              `      <guid isPermaLink="false">${escXml(guid)}</guid>`,
              `      <pubDate>${pub}</pubDate>`,
              `      <description>${escXml(desc)}</description>`,
              '    </item>'
            ].join('\n');
          })
          .join('\n');
        const rssXml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
          '  <channel>',
          '    <title>Veille hydro-météorologique Locke Head — William Guindon</title>',
          '    <link>https://williamguindon.me/veille-locke-head.html</link>',
          '    <atom:link href="https://williamguindon.me/veille-locke-head.xml" rel="self" type="application/rss+xml"/>',
          '    <description>Flux RSS dédié aux alertes hydro-météorologiques exploratoires du secteur Ruisseau Locke Head / boul. Céloron (Blainville). Indicateur d\'aide à l\'observation terrain — ne prouve pas un rejet.</description>',
          '    <language>fr-ca</language>',
          `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
          rssItems,
          '  </channel>',
          '</rss>',
          ''
        ].join('\n');
        fs.writeFileSync(RSS_FILE, rssXml, 'utf8');
      }
      const { generateLockeheadIcs } = require('./generate-lockehead-ics');
      generateLockeheadIcs();
    } catch (histErr) {
      console.warn('Avertissement mise à jour locke-head-history.json:', histErr.message);
    }
  }

  if (isNewAlert) {
    await sendWebhookIfConfigured(output);
  }

  console.log(JSON.stringify(output, null, 2));
}

main().catch((err) => {
  console.error('Erreur locke-head-alert:', err.message);
  process.exit(1);
});
