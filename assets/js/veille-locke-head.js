(function () {
  "use strict";

  const LANG = (document.documentElement.lang || "fr").toLowerCase().slice(0, 2);
  const PUSH_KEY = "wg_lockehead_push_enabled";
  const LAST_KEY = "wg_lockehead_last_seen_alert";
  let IS_EMBED = false;
  let IS_COMPACT = false;
  let CHART_RANGE = "all";
  let LAST_CHART_ARGS = null;
  try {
    const sp = new URLSearchParams(window.location.search);
    IS_EMBED = (window.self !== window.top) || sp.has("embed");
    IS_COMPACT = sp.get("embed") === "compact";
  } catch (_) {
    IS_EMBED = true;
  }

  function svgDot(color) {
    return `<svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true" style="display:inline-block;vertical-align:middle;margin-right:6px;"><circle cx="6" cy="6" r="5" fill="${color}"/></svg>`;
  }

  const SVG_BELL = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:text-bottom;margin-right:6px;"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
  const SVG_CHECK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:text-bottom;margin-right:6px;"><polyline points="20 6 9 17 4 12"/></svg>';

  const I18N = {
    fr: {
      levelLabels: {
        AUCUNE: svgDot("#10b981") + "Normal — Rien de particulier",
        PAS_DE_SIGNAL_SELON_HEURISTIQUE: svgDot("#10b981") + "Normal — Rien de particulier",
        VERT: svgDot("#10b981") + "Normal — Rien de particulier",
        JAUNE: svgDot("#f59e0b") + "À surveiller — Pluie ou dégel en vue",
        SURVEILLANCE_METEO: svgDot("#f59e0b") + "À surveiller — Pluie ou dégel en vue",
        ROUGE: svgDot("#ef4444") + "Alerte élevée — Risque fort de ruissellement",
        SURVEILLANCE_RENFORCEE: svgDot("#ef4444") + "Alerte élevée — Risque fort de ruissellement",
        SURVEILLANCE_OBSERVATION_SOL: svgDot("#ef4444") + "Alerte élevée — Forte pluie observée au sol"
      },
      transitionLabels: {
        NOUVELLE_ALERTE: "Nouvelle alerte",
        MAINTIEN: "Maintien",
        HAUSSE_ROUGE: "Passage au rouge",
        MAINTIEN_ROUGE: "Maintien au rouge",
        BAISSE_ROUGE_VERS_JAUNE: "Baisse (rouge vers jaune)",
        RETOUR_VERT: "Retour au vert (calme)",
        DESCALADE: "Baisse vers le vert",
        DIRECT_WORKER: "En direct (Worker)"
      },
      modelNames: {
        gem_seamless: "Météo Canada",
        gfs_seamless: "Météo États-Unis",
        ecmwf_ifs: "Météo Europe",
        icon_seamless: "Météo Allemagne",
        open_meteo_consensus: "Synthèse des modèles"
      },
      voteLabels: {
        ROUGE_EXPLORATOIRE: "Alerte élevée",
        JAUNE_EXPLORATOIRE: "À surveiller",
        AUCUN_SEUIL_EXPLORATOIRE: "Normal",
        GEL_PRECIPITATION_SOLIDE: "Gel / neige"
      },
      updated: "Mis à jour",
      currentHour: "En ce moment",
      nextPeak: "Prochain moment à surveiller",
      precip24h: "Pluie accumulée (24 h / 3 jours)",
      cehqLabel: "Niveau de la Rivière aux Chiens (CEHQ)",
      nonePeak: "Rien à signaler dans les prochaines 24 h",
      consensusFmt: function (r, y, tot) {
        if (tot === 0) return "Détails modèles non inclus dans ce relevé";
        if (tot === 1 && r === 1) return "Synthèse Open-Meteo en alerte élevée";
        if (tot === 1 && y === 1) return "Synthèse Open-Meteo à surveiller";
        if (r >= 2) return `${r} modèles météo sur ${tot} en alerte élevée`;
        if (y + r >= 2) return `${y + r} modèles météo sur ${tot} à surveiller`;
        return `Situation calme (${tot} modèles vérifiés)`;
      },
      detailsTech: "Voir le détail des modèles",
      pushOn: SVG_CHECK + "Notifications Push Locke Head activées (canal séparé)",
      pushOff: SVG_BELL + "Activer les notifications Push Locke Head (séparées)",
      pushDenied: "Notifications bloquées par votre navigateur (autorisez-les dans les réglages).",
      pushUnsupported: "Votre navigateur ne supporte pas les notifications Web Push.",
      pushTestTitle: "Veille Locke Head — Canal séparé activé",
      pushTestBody: "Vous recevrez uniquement les alertes hydro-météorologiques Locke Head lors d'une mise à jour."
    },
    en: {
      levelLabels: {
        AUCUNE: svgDot("#10b981") + "Normal — Nothing unusual",
        PAS_DE_SIGNAL_SELON_HEURISTIQUE: svgDot("#10b981") + "Normal — Nothing unusual",
        VERT: svgDot("#10b981") + "Normal — Nothing unusual",
        JAUNE: svgDot("#f59e0b") + "Watch — Rain or thaw ahead",
        SURVEILLANCE_METEO: svgDot("#f59e0b") + "Watch — Rain or thaw ahead",
        ROUGE: svgDot("#ef4444") + "High Watch — Strong runoff conditions",
        SURVEILLANCE_RENFORCEE: svgDot("#ef4444") + "High Watch — Strong runoff conditions",
        SURVEILLANCE_OBSERVATION_SOL: svgDot("#ef4444") + "High Watch — Heavy rain observed on ground"
      },
      transitionLabels: {
        NOUVELLE_ALERTE: "New alert",
        MAINTIEN: "Maintained",
        HAUSSE_ROUGE: "Upgraded to Red",
        MAINTIEN_ROUGE: "Red maintained",
        BAISSE_ROUGE_VERS_JAUNE: "Lowered (Red to Yellow)",
        RETOUR_VERT: "Back to Green (calm)",
        DESCALADE: "Lowered to Green",
        DIRECT_WORKER: "Live (Worker)"
      },
      modelNames: {
        gem_seamless: "Canada Weather",
        gfs_seamless: "US Weather",
        ecmwf_ifs: "Europe Weather",
        icon_seamless: "Germany Weather",
        open_meteo_consensus: "Models Summary"
      },
      voteLabels: {
        ROUGE_EXPLORATOIRE: "High watch",
        JAUNE_EXPLORATOIRE: "Watch",
        AUCUN_SEUIL_EXPLORATOIRE: "Normal",
        GEL_PRECIPITATION_SOLIDE: "Freeze / snow"
      },
      updated: "Updated",
      currentHour: "Right now",
      nextPeak: "Next window to watch",
      precip24h: "Total rain (24h / 3 days)",
      cehqLabel: "Rivière aux Chiens level (CEHQ)",
      nonePeak: "Nothing unusual in the next 24h",
      consensusFmt: function (r, y, tot) {
        if (tot === 0) return "Model details omitted in this snapshot";
        if (tot === 1 && r === 1) return "Open-Meteo consensus: High Watch";
        if (tot === 1 && y === 1) return "Open-Meteo consensus: Watch";
        if (r >= 2) return `${r} out of ${tot} weather models on High Watch`;
        if (y + r >= 2) return `${y + r} out of ${tot} weather models on Watch`;
        return `Calm conditions (${tot} models checked)`;
      },
      detailsTech: "Model breakdown",
      pushOn: SVG_CHECK + "Locke Head Push notifications enabled (separate channel)",
      pushOff: SVG_BELL + "Enable Locke Head Push notifications (separate)",
      pushDenied: "Notifications are blocked by your browser settings.",
      pushUnsupported: "Your browser does not support Web Push notifications.",
      pushTestTitle: "Locke Head Watch — Separate channel enabled",
      pushTestBody: "You will only receive Locke Head hydro-meteorological watch alerts on updates."
    },
    es: {
      levelLabels: {
        AUCUNE: svgDot("#10b981") + "Normal — Sin novedad",
        PAS_DE_SIGNAL_SELON_HEURISTIQUE: svgDot("#10b981") + "Normal — Sin novedad",
        VERT: svgDot("#10b981") + "Normal — Sin novedad",
        JAUNE: svgDot("#f59e0b") + "En vigilancia — Lluvia o deshielo previsto",
        SURVEILLANCE_METEO: svgDot("#f59e0b") + "En vigilancia — Lluvia o deshielo previsto",
        ROUGE: svgDot("#ef4444") + "Alerta alta — Fuerte riesgo de escorrentía",
        SURVEILLANCE_RENFORCEE: svgDot("#ef4444") + "Alerta alta — Fuerte riesgo de escorrentía",
        SURVEILLANCE_OBSERVATION_SOL: svgDot("#ef4444") + "Alerta alta — Lluvia fuerte observada en tierra"
      },
      transitionLabels: {
        NOUVELLE_ALERTE: "Nueva alerta",
        MAINTIEN: "Se mantiene",
        HAUSSE_ROUGE: "Subida a rojo",
        MAINTIEN_ROUGE: "Rojo mantenido",
        BAISSE_ROUGE_VERS_JAUNE: "Bajada (rojo a amarillo)",
        RETOUR_VERT: "Vuelta a verde (calma)",
        DESCALADE: "Bajada a verde",
        DIRECT_WORKER: "En vivo (Worker)"
      },
      modelNames: {
        gem_seamless: "Meteo Canadá",
        gfs_seamless: "Meteo EE. UU.",
        ecmwf_ifs: "Meteo Europa",
        icon_seamless: "Meteo Alemania",
        open_meteo_consensus: "Resumen de modelos"
      },
      voteLabels: {
        ROUGE_EXPLORATOIRE: "Alerta alta",
        JAUNE_EXPLORATOIRE: "Vigilancia",
        AUCUN_SEUIL_EXPLORATOIRE: "Normal",
        GEL_PRECIPITATION_SOLIDE: "Helada / nieve"
      },
      updated: "Actualizado",
      currentHour: "Ahora mismo",
      nextPeak: "Próximo momento a vigilar",
      precip24h: "Lluvia acumulada (24 h / 3 días)",
      cehqLabel: "Nivel Rivière aux Chiens (CEHQ)",
      nonePeak: "Nada particular en las próximas 24 h",
      consensusFmt: function (r, y, tot) {
        if (tot === 0) return "Detalles de modelos no incluidos";
        if (tot === 1 && r === 1) return "Consenso Open-Meteo: Alerta alta";
        if (tot === 1 && y === 1) return "Consenso Open-Meteo: Vigilancia";
        if (r >= 2) return `${r} de ${tot} modelos en alerta alta`;
        if (y + r >= 2) return `${y + r} de ${tot} modelos en vigilancia`;
        return `Situación tranquila (${tot} modelos revisados)`;
      },
      detailsTech: "Detalle por modelo",
      pushOn: SVG_CHECK + "Notificaciones Push Locke Head activadas (canal separado)",
      pushOff: SVG_BELL + "Activar notificaciones Push Locke Head (separadas)",
      pushDenied: "Notificaciones bloqueadas por el navegador.",
      pushUnsupported: "Su navegador no admite notificaciones Web Push.",
      pushTestTitle: "Vigilancia Locke Head — Canal separado activado",
      pushTestBody: "Solo recibirá alertas hidrometeorológicas de Locke Head cuando haya cambios."
    }
  }[LANG] || {};

  function applyEmbedMode() {
    if (!IS_EMBED) return;
    document.documentElement.classList.add("wg-lockehead-embed");
    document.querySelectorAll('[data-hide-on-embed="true"], #navbar-placeholder').forEach(function (el) {
      el.style.setProperty("display", "none", "important");
    });
    const main = document.querySelector("main");
    if (main) {
      main.style.margin = "10px auto";
      main.style.padding = "0 12px";
      main.style.maxWidth = "680px";
    }
    const embedLegal = document.getElementById("lockehead-embed-legal");
    if (embedLegal) {
      embedLegal.style.setProperty("display", "block", "important");
      embedLegal.style.setProperty("visibility", "visible", "important");
      embedLegal.style.setProperty("opacity", "1", "important");
    }
  }

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function formatHumanDate(val) {
    if (!val) return "—";
    const s = String(val).trim();
    const loc = LANG === "en" ? "en-CA" : LANG === "es" ? "es-ES" : "fr-CA";
    // Case 1: ISO UTC or full timestamp
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) {
        const dPart = new Intl.DateTimeFormat(loc, { timeZone: "America/Toronto", weekday: "long", day: "numeric", month: "short" }).format(d);
        const tPart = new Intl.DateTimeFormat(loc, { timeZone: "America/Toronto", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
        return LANG === "fr" ? `${dPart} à ${tPart}` : `${dPart} ${tPart}`;
      }
    }
    // Case 2: "YYYY-MM-DD HH h MM (America/Toronto)" or "YYYY-MM-DD HH:MM"
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2})(?:\s*h\s*|:)(\d{2})/);
    if (m) {
      const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0));
      const dayPart = new Intl.DateTimeFormat(loc, { timeZone: "UTC", weekday: "long", day: "numeric", month: "short" }).format(d);
      const timeStr = LANG === "fr" ? `${m[4]} h ${m[5]}` : `${m[4]}:${m[5]}`;
      return LANG === "fr" ? `${dayPart} à ${timeStr}` : LANG === "es" ? `${dayPart} a las ${timeStr}` : `${dayPart} at ${timeStr}`;
    }
    return s;
  }

  function formatRainPlain(p1, p24) {
    const v1 = p1 != null ? Number(p1) : null;
    const v24 = p24 != null ? Number(p24) : null;
    const f1 = v1 != null ? String(v1).replace(".", LANG === "en" ? "." : ",") : "—";
    const f24 = v24 != null ? String(v24).replace(".", LANG === "en" ? "." : ",") : "—";
    let desc = "";
    if (v1 == null) {
      desc = "";
    } else if (v1 >= 5) {
      desc = LANG === "en" ? "heavy rain" : LANG === "es" ? "lluvia fuerte" : "forte pluie";
    } else if (v1 >= 1) {
      desc = LANG === "en" ? "moderate rain" : LANG === "es" ? "lluvia moderada" : "pluie modérée";
    } else if (v1 > 0) {
      desc = LANG === "en" ? "light rain" : LANG === "es" ? "lluvia ligera" : "pluie légère";
    } else {
      desc = LANG === "en" ? "dry / trace" : LANG === "es" ? "seco / llovizna mínima" : "temps sec ou trace";
    }
    if (LANG === "en") return `${desc ? desc + " — " : ""}${f1} mm/h, ${f24} mm over 24h`;
    if (LANG === "es") return `${desc ? desc + " — " : ""}${f1} mm/h, ${f24} mm en 24 h`;
    return `${desc ? desc + " — " : ""}${f1} mm/h, cumul de ${f24} mm sur 24 h`;
  }

  function badgeColor(level) {
    const u = String(level || "").toUpperCase();
    if (u.includes("ROUGE") || u.includes("RENFORCEE")) return { bg: "rgba(220,38,38,0.14)", border: "#ef4444", text: "#b91c1c" };
    if (u.includes("JAUNE") || u.includes("METEO")) return { bg: "rgba(245,158,11,0.16)", border: "#f59e0b", text: "#b45309" };
    return { bg: "rgba(16,185,129,0.12)", border: "#10b981", text: "#047857" };
  }

  let LIVE_PROMISE = null;
  function fetchLiveAlert(forceRefresh) {
    if (forceRefresh || !LIVE_PROMISE) {
      const qs = "?_t=" + Date.now();
      LIVE_PROMISE = fetch("/api/locke-head-live" + qs, { cache: "no-store" })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .catch(function () {
          return fetch("/data/locke-head-alert.json" + qs, { cache: "no-store" }).then(function (r2) {
            if (!r2.ok) throw new Error("HTTP " + r2.status);
            return r2.json();
          });
        });
    }
    return LIVE_PROMISE;
  }

  async function renderLive(forceRefresh) {
    const box = document.getElementById("lockehead-live-status");
    if (!box) return;
    try {
      const data = await fetchLiveAlert(forceRefresh);
      const cur = data.current_hour || {};
      const hi = data.highest_alert || null;
      const lvl = hi ? hi.level : (cur.level || "AUCUNE");
      const c = badgeColor(lvl);
      const labelHtml = (I18N.levelLabels && I18N.levelLabels[lvl]) || esc(lvl);

      const isAlert = levelToScore(lvl) >= 1;
      const svgPhone = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:text-bottom;margin-right:5px;"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
      const svgCal = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:text-bottom;margin-right:5px;"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';

      let icsHref = "";
      if (isAlert && hi && hi.time) {
        const mCal = String(hi.time).match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2})(?:\s*h\s*|:)(\d{2})/);
        if (mCal) {
          const dtStart = `${mCal[1]}${mCal[2]}${mCal[3]}T${mCal[4]}${mCal[5]}00`;
          const endH = String(Math.min(23, Number(mCal[4]) + 2)).padStart(2, "0");
          const dtEnd = `${mCal[1]}${mCal[2]}${mCal[3]}T${endH}${mCal[5]}00`;
          const icsBody = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//William Guindon//Veille Locke Head//FR",
            "BEGIN:VEVENT",
            `UID:lockehead-${dtStart}@williamguindon.me`,
            `DTSTAMP:${dtStart}Z`,
            `DTSTART;TZID=America/Toronto:${dtStart}`,
            `DTEND;TZID=America/Toronto:${dtEnd}`,
            `SUMMARY:${LANG === "en" ? "Locke Head Runoff Watch" : LANG === "es" ? "Vigilancia escorrentía Locke Head" : "Veille ruissellement Locke Head"} (${lvl})`,
            "LOCATION:45.679517,-73.864329 (Ruisseau Locke Head, Blainville — voie publique)",
            "DESCRIPTION:Point d'observation public (Google Maps: https://www.google.com/maps?q=45.679517,-73.864329). Veille météo exploratoire : observer uniquement depuis la voie publique.",
            "END:VEVENT",
            "END:VCALENDAR"
          ].join("\r\n");
          icsHref = "data:text/calendar;charset=utf-8," + encodeURIComponent(icsBody);
        }
      }
      const calBtn = icsHref
        ? `<a href="${icsHref}" download="veille-locke-head.ics" class="btn btn-outline-sm">${svgCal}${LANG === "en" ? "Add window to calendar (.ics)" : LANG === "es" ? "Añadir al calendario (.ics)" : "Ajouter au calendrier (.ics)"}</a>`
        : "";

      const enforcementBox = isAlert ? (
        LANG === "en" ? `
          <div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--panel-solid,#fff);border:1px solid ${c.border};font-size:0.84rem;line-height:1.5;">
            <strong>Federal Enforcement &amp; Environmental Emergency Numbers:</strong>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;">
              <a href="tel:+18662832333" class="btn btn-outline-sm">${svgPhone}ECCC Federal Enforcement (NEEC): 1-866-283-2333</a>
              <a href="tel:+18666945454" class="btn btn-outline-sm">${svgPhone}Urgence Environnement Québec: 1-866-694-5454</a>
              ${calBtn}
              <a href="https://www.google.com/maps?q=45.679517,-73.864329" target="_blank" rel="noopener" class="btn btn-outline-sm">Google Maps (45°40'46.3"N 73°51'51.6"W)</a>
              <a href="https://ul.waze.com/ul?ll=45.679517%2C-73.864329&amp;navigate=yes" target="_blank" rel="noopener" class="btn btn-outline-sm">Waze</a>
            </div>
            <div style="margin-top:5px;font-size:0.78rem;color:var(--text-muted,#475569);">Observe from public roads only; never approach ditches or water.</div>
          </div>
        ` : LANG === "es" ? `
          <div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--panel-solid,#fff);border:1px solid ${c.border};font-size:0.84rem;line-height:1.5;">
            <strong>Teléfonos federales de aplicación de la ley y emergencia ambiental:</strong>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;">
              <a href="tel:+18662832333" class="btn btn-outline-sm">${svgPhone}Agentes federales ECCC (CNUE): 1-866-283-2333</a>
              <a href="tel:+18666945454" class="btn btn-outline-sm">${svgPhone}Urgence Environnement Québec: 1-866-694-5454</a>
              ${calBtn}
              <a href="https://www.google.com/maps?q=45.679517,-73.864329" target="_blank" rel="noopener" class="btn btn-outline-sm">Google Maps (45°40'46.3"N 73°51'51.6"W)</a>
              <a href="https://ul.waze.com/ul?ll=45.679517%2C-73.864329&amp;navigate=yes" target="_blank" rel="noopener" class="btn btn-outline-sm">Waze</a>
            </div>
            <div style="margin-top:5px;font-size:0.78rem;color:var(--text-muted,#475569);">Observe solo desde la vía pública; nunca se acerque a zanjas o agua.</div>
          </div>
        ` : `
          <div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--panel-solid,#fff);border:1px solid ${c.border};font-size:0.84rem;line-height:1.5;">
            <strong>Numéros fédéraux des agents d'application de la loi (en cas d'écoulement suspect observé) :</strong>
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;">
              <a href="tel:+18662832333" class="btn btn-outline-sm">${svgPhone}Agents fédéraux ECCC (CNUE) : 1 866 283-2333</a>
              <a href="tel:+18666945454" class="btn btn-outline-sm">${svgPhone}Urgence Environnement Québec : 1 866 694-5454</a>
              ${calBtn}
              <a href="https://www.google.com/maps?q=45.679517,-73.864329" target="_blank" rel="noopener" class="btn btn-outline-sm">Google Maps (45°40'46.3"N 73°51'51.6"W)</a>
              <a href="https://ul.waze.com/ul?ll=45.679517%2C-73.864329&amp;navigate=yes" target="_blank" rel="noopener" class="btn btn-outline-sm">Waze</a>
            </div>
            <div style="margin-top:5px;font-size:0.78rem;color:var(--text-muted,#475569);">Observez uniquement depuis la voie publique ; ne vous approchez jamais des fossés ni des eaux.</div>
          </div>
        `
      ) : "";

      const modelKeys = data && data.models ? Object.keys(data.models) : [];
      let modelsBarsHtml = "";
      if (modelKeys.length) {
        const alertModelsCount = modelKeys.filter(function (k) {
          const v = String((data.models[k] && data.models[k].vote) || "");
          return v.includes("ROUGE") || v.includes("JAUNE");
        }).length;
        const falseStartBadge = (!isAlert && alertModelsCount === 1)
          ? `<div style="margin-top:6px;padding:6px 10px;border-radius:6px;background:rgba(100,116,139,0.10);border:1px solid rgba(100,116,139,0.28);font-size:0.8rem;color:var(--text-muted,#475569);font-weight:600;">${svgDot("#64748b")}${esc(LANG === "en" ? "Possible false start (only 1 of 4 models flagged — unconfirmed)" : LANG === "es" ? "Posible falsa alarma inicial (solo 1 de 4 modelos — sin confirmar)" : "Faux départ possible (1 seul modèle sur 4 — à confirmer)")}</div>`
          : "";
        const bars = modelKeys.map(function (k) {
          const item = data.models[k] || {};
          const v = String(item.vote || "");
          const barCol = v.includes("ROUGE") ? "#ef4444" : v.includes("JAUNE") ? "#f59e0b" : v.includes("GEL") ? "#38bdf8" : "#10b981";
          const pct = Math.min(100, Math.max(8, Math.round((Number(item.h72 || 0) / 45) * 100)));
          const mLabel = (I18N.modelNames && I18N.modelNames[k]) || k;
          const vLabel = (I18N.voteLabels && I18N.voteLabels[v]) || v;
          return `
            <div style="font-size:0.78rem;">
              <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:2px;">
                <span style="font-weight:600;">${esc(mLabel)}</span>
                <span style="color:var(--text-muted,#475569);">${esc(vLabel)} (${esc(item.h24 ?? 0)} / ${esc(item.h72 ?? 0)} mm)</span>
              </div>
              <div style="height:6px;border-radius:999px;background:rgba(148,163,184,0.22);overflow:hidden;">
                <div style="width:${pct}%;height:100%;background:${barCol};border-radius:999px;"></div>
              </div>
            </div>
          `;
        }).join("");
        modelsBarsHtml = `
          <div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:var(--panel-solid,#fff);border:1px solid var(--border,#e2e8f0);">
            <div style="font-size:0.78rem;font-weight:700;color:var(--text-muted,#475569);margin-bottom:8px;">${esc(LANG === "en" ? "4 Weather Models Comparison (24h / 72h)" : LANG === "es" ? "Comparación de los 4 modelos meteo (24 h / 72 h)" : "Accord des 4 modèles météo (cumul 24 h / 72 h)")}</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px 14px;">${bars}</div>
            ${falseStartBadge}
          </div>
        `;
      }

      const svgShare = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:text-bottom;margin-right:5px;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
      const pageShareUrl = `https://williamguindon.me/${LANG === "en" ? "en/" : LANG === "es" ? "es/" : ""}veille-locke-head.html`;
      const smsMsg = encodeURIComponent(`Veille Locke Head (Blainville) — ${lvl} (${formatHumanDate(data.updated_at)}) : ${pageShareUrl}`);
      const shareBtnHtml = IS_COMPACT ? "" : `
        <button type="button" id="btn-lockehead-share" class="btn btn-outline-sm" style="font-size:0.78rem;padding:4px 10px;">${svgShare}${esc(LANG === "en" ? "Share status" : LANG === "es" ? "Compartir estado" : "Partager cette veille")}</button>
        <a href="sms:?&body=${smsMsg}" class="btn btn-outline-sm" style="font-size:0.78rem;padding:4px 9px;text-decoration:none;">SMS</a>
        <a href="https://wa.me/?text=${smsMsg}" target="_blank" rel="noopener noreferrer" class="btn btn-outline-sm" style="font-size:0.78rem;padding:4px 9px;text-decoration:none;">WhatsApp</a>
      `;
      const calmEta = data.calm_return_local || data.fin_vigilance_estimee || null;
      const calmEtaHtml = calmEta
        ? `<div style="margin-top:4px;font-size:0.78rem;color:#047857;font-weight:700;">${esc(LANG === "en" ? "Estimated return to calm:" : LANG === "es" ? "Vuelta estimada a la calma:" : "Retour au calme prévu :")} ${esc(formatHumanDate(calmEta))}</div>`
        : "";
      const curTimeNote = formatHumanDate(data.updated_at);

      box.innerHTML = `
        <div style="border:1px solid ${c.border};border-left:5px solid ${c.border};background:${c.bg};border-radius:12px;padding:18px 20px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
            <strong style="font-size:1.1rem;color:${c.text};">${labelHtml}</strong>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
              <span style="font-size:0.85rem;color:var(--text-muted,#475569);">${esc(I18N.updated)}: <strong>${esc(formatHumanDate(data.updated_at))}</strong></span>
              ${shareBtnHtml}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:${IS_COMPACT ? "0" : "12px"};">
            ${IS_COMPACT ? "" : `<div style="background:var(--panel-solid,#fff);border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:10px 12px;">
              <div style="font-size:0.78rem;color:var(--text-muted,#64748b);">${esc(LANG === "en" ? "Conditions at update" : LANG === "es" ? "Condiciones al corte" : "Conditions à la mise à jour")} (${esc(curTimeNote)})</div>
              <div style="font-weight:700;margin-top:4px;">${esc(formatRainPlain(cur.precip_1h, cur.precip_24h))}${cur.temp_c != null ? ` · ${esc(cur.temp_c)} °C` : ""}</div>
            </div>`}
            <div style="background:var(--panel-solid,#fff);border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:10px 12px;">
              <div style="font-size:0.78rem;color:var(--text-muted,#64748b);">${esc(I18N.nextPeak)}</div>
              <div style="font-weight:700;margin-top:4px;">${hi ? esc(formatHumanDate(hi.time) + " : " + formatRainPlain(hi.precip_1h, hi.precip_24h)) : esc(I18N.nonePeak)}</div>
              ${calmEtaHtml}
            </div>
            ${IS_COMPACT ? "" : `<div style="background:var(--panel-solid,#fff);border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:10px 12px;">
              <div style="font-size:0.78rem;color:var(--text-muted,#64748b);">${esc(I18N.precip24h)}</div>
              <div style="font-weight:700;margin-top:4px;">${esc(cur.precip_24h ?? "—")} mm (24 h) · ${esc(cur.precip_3d ?? "—")} mm (3 jours)</div>
            </div>`}
          </div>
          ${IS_COMPACT ? "" : modelsBarsHtml}
          ${!IS_COMPACT && data.intervention_window_note ? `<p style="margin:8px 0 0;font-size:0.86rem;color:var(--text-muted,#475569);">${esc(data.intervention_window_note)}</p>` : ""}
          ${IS_COMPACT ? "" : enforcementBox}
        </div>
      `;

      const shareBtn = document.getElementById("btn-lockehead-share");
      if (shareBtn) {
        shareBtn.addEventListener("click", async function () {
          const shareUrl = `https://williamguindon.me/${LANG === "en" ? "en/" : LANG === "es" ? "es/" : ""}veille-locke-head.html`;
          const shareText = `Veille Locke Head (Blainville) — ${formatHumanDate(data.updated_at)} : ${shareUrl}`;
          if (navigator.share) {
            try {
              await navigator.share({ title: document.title, text: shareText, url: shareUrl });
              return;
            } catch (_) {}
          }
          try {
            await navigator.clipboard.writeText(shareText);
            shareBtn.innerHTML = SVG_CHECK + esc(LANG === "en" ? "Copied!" : LANG === "es" ? "¡Copiado!" : "Copié !");
          } catch (_) {}
        });
      }

      maybeNotifyNewAlert(data);
    } catch (err) {
      box.textContent = "Impossible de charger /data/locke-head-alert.json (" + err.message + ").";
    }
  }

  function renderForecastFuture(historyData, liveData) {
    const el = document.getElementById("lockehead-future-box");
    if (!el) return;

    if (liveData) {
      const liveCur = liveData.current_hour || {};
      const liveHi = liveData.highest_alert || null;
      const liveLvl = liveHi ? liveHi.level : (liveCur.level || "AUCUNE");
      if (levelToScore(liveLvl) === 0) {
        const calmTitle = LANG === "en"
          ? "Weather Outlook (up to 7 days / 168h)"
          : LANG === "es"
            ? "Pronóstico meteorológico (hasta 7 días / 168 h)"
            : "Horizon météorologique (jusqu'à 7 jours / 168 h)";
        const calmMsg = LANG === "en"
          ? "Normal (Green) — No critical runoff window forecast ahead."
          : LANG === "es"
            ? "Normal (Verde) — Ninguna franja crítica de escorrentía prevista."
            : "Normal (Vert) — Aucun créneau critique de ruissellement prévu à venir.";
        el.innerHTML = `
          <div style="border:1px solid #10b981;border-left:5px solid #10b981;background:rgba(16,185,129,0.09);border-radius:10px;padding:12px 16px;">
            <div style="font-weight:700;color:#047857;margin-bottom:4px;">${svgDot("#10b981")}${esc(calmTitle)}</div>
            <div style="font-size:0.9rem;color:#065f46;">${esc(calmMsg)}</div>
          </div>
        `;
        return;
      }
    }

    const hi = liveData && liveData.highest_alert ? liveData.highest_alert : null;
    const latest = (liveData && liveData.models && hi)
      ? {
          target_local: hi.time,
          level: hi.level,
          models: liveData.models,
          cehq_046502_m: liveData.cehq_046502_m
        }
      : ((historyData && historyData.events && historyData.events.length)
          ? historyData.events[historyData.events.length - 1]
          : null);

    const targetLabel = LANG === "en" ? "Next targeted window (forecast)" : LANG === "es" ? "Próxima franja prevista (pronóstico)" : "Prochain créneau anticipé (prévision)";
    const items = [];
    if (latest) {
      const c = badgeColor(latest.level);
      const lvlHtml = (I18N.levelLabels && I18N.levelLabels[latest.level]) || esc(latest.level);
      const m = latest.models || {};
      const keys = Object.keys(m);
      const redCount = keys.filter(function (k) { return String(m[k].vote || "").includes("ROUGE"); }).length;
      const yellowCount = keys.filter(function (k) { return String(m[k].vote || "").includes("JAUNE"); }).length;
      const plainSummary = I18N.consensusFmt ? I18N.consensusFmt(redCount, yellowCount, keys.length) : "";
      const mLine = keys.map(function (k) {
        const mLabel = (I18N.modelNames && I18N.modelNames[k]) || k;
        const vLabel = (I18N.voteLabels && I18N.voteLabels[m[k].vote]) || m[k].vote;
        return `${esc(mLabel)}: ${esc(vLabel)} (48h=${esc(m[k].h48 ?? "—")}mm, 72h=${esc(m[k].h72 ?? "—")}mm)`;
      }).join(" · ");
      items.push(`
        <div style="border:1px solid ${c.border};border-left:5px solid ${c.border};background:${c.bg};border-radius:10px;padding:14px 16px;">
          <div style="font-weight:700;color:${c.text};margin-bottom:6px;">${esc(targetLabel)} : ${esc(formatHumanDate(latest.target_local))} — ${lvlHtml}</div>
          <div style="font-size:0.9rem;line-height:1.55;margin-bottom:6px;"><strong>${esc(plainSummary)}</strong>${latest.cehq_046502_m ? ` · ${esc(I18N.cehqLabel)} : <strong>${esc(latest.cehq_046502_m)} m</strong>` : ""}</div>
          <details style="font-size:0.8rem;color:var(--text-muted,#475569);margin-top:4px;">
            <summary style="cursor:pointer;font-weight:600;">${esc(I18N.detailsTech)}</summary>
            <div style="margin-top:6px;">${mLine}</div>
          </details>
        </div>
      `);
    }
    if (hi && (!latest || hi.time !== latest.target_local)) {
      items.push(`
        <div style="border:1px solid var(--border,#e2e8f0);border-radius:10px;padding:12px 14px;background:var(--panel-solid,#fff);margin-top:10px;font-size:0.88rem;">
          <strong>24h (${esc(hi.time)}) :</strong> ${esc(hi.precip_1h)} mm/h · 24h: ${esc(hi.precip_24h)} mm
        </div>
      `);
    }
    el.innerHTML = items.join("") || "—";
  }

  let ALL_EVENTS = [];
  let ACTIVE_FILTER = "all";
  const PAGE_SIZE = 25;
  let CURRENT_PAGE = 1;
  let SHOW_ALL_ROWS = false;

  function renderReliability(data) {
    const box = document.getElementById("lockehead-reliability-box");
    if (!box) return;
    const events = (data && data.events) || [];
    const reds = events.filter(function (e) { return e.color === "red"; }).length;
    const yellows = events.filter(function (e) { return e.color === "yellow"; }).length;
    const greens = events.filter(function (e) { return e.color === "green" || levelToScore(e.level || e.color) === 0; }).length;
    const noSpills = events.filter(function (e) { return e.field_outcome === "NO_SPILL"; }).length;

    const labels = LANG === "en" ? {
      title: "Archived Bulletins Log (Runoff Conditions)",
      note: "Citizen logistics aid only (rain, snowmelt & soil saturation radar — not an industrial discharge detector). For full credibility, weather alerts with no visible discharge on site and returns to Green are also archived here.",
      countsHtml: `${svgDot("#ef4444")}${reds} Red · ${svgDot("#f59e0b")}${yellows} Yellow · ${svgDot("#10b981")}${greens} Green / calm${noSpills ? ` · ${noSpills} without visible spill` : ""}`,
      fAll: `All (${events.length})`,
      fRed: svgDot("#ef4444") + `Red (${reds})`,
      fYellow: svgDot("#f59e0b") + `Yellow (${yellows})`,
      fGreen: svgDot("#10b981") + `Green (${greens})`
    } : LANG === "es" ? {
      title: "Historial de boletines archivados (condiciones de escorrentía)",
      note: "Ayuda logística ciudadana únicamente (radar de lluvia, deshielo y saturación — no un detector de vertidos industriales). Para total credibilidad, también se archivan aquí las alertas sin vertido visible y las vueltas a Verde.",
      countsHtml: `${svgDot("#ef4444")}${reds} Rojos · ${svgDot("#f59e0b")}${yellows} Amarillos · ${svgDot("#10b981")}${greens} Verdes / calma${noSpills ? ` · ${noSpills} sin vertido visible` : ""}`,
      fAll: `Todos (${events.length})`,
      fRed: svgDot("#ef4444") + `Rojo (${reds})`,
      fYellow: svgDot("#f59e0b") + `Amarillo (${yellows})`,
      fGreen: svgDot("#10b981") + `Verde (${greens})`
    } : {
      title: "Journal des bulletins archivés (conditions de ruissellement)",
      note: "Aide logistique citoyenne uniquement (radar de pluie, fonte et saturation — non un détecteur de rejets industriels). Par souci de crédibilité, les alertes météo sans rejet visible sur place (« fausses alertes ») et les retours au Vert sont aussi conservés ici.",
      countsHtml: `${svgDot("#ef4444")}${reds} Rouge · ${svgDot("#f59e0b")}${yellows} Jaune · ${svgDot("#10b981")}${greens} Vert / calme${noSpills ? ` · ${noSpills} sans rejet visible` : ""}`,
      fAll: `Toutes (${events.length})`,
      fRed: svgDot("#ef4444") + `Rouge (${reds})`,
      fYellow: svgDot("#f59e0b") + `Jaune (${yellows})`,
      fGreen: svgDot("#10b981") + `Vert (${greens})`
    };

    box.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border:1px solid var(--border,#e2e8f0);border-left:5px solid #0f766e;border-radius:10px;background:rgba(15,118,110,0.06);margin-bottom:12px;">
        <div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:2px;">
            <span style="font-size:0.88rem;color:var(--text,#0f172a);font-weight:800;">${esc(labels.title)}</span>
            <a href="/data/locke-head-history.json.ots" download style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid #10b981;color:#047857;font-size:0.74rem;font-weight:700;text-decoration:none;">${svgDot("#10b981")}${esc(LANG === "en" ? "Bitcoin Verified (.ots)" : LANG === "es" ? "Verificado en Bitcoin (.ots)" : "Vérifié sur Bitcoin (.ots)")}</a>
          </div>
          <div style="font-size:0.83rem;color:var(--text-muted,#475569);line-height:1.5;">${esc(labels.note)}</div>
          <div style="font-size:0.82rem;font-weight:600;margin-top:4px;">${labels.countsHtml}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <button type="button" class="btn btn-outline-sm" data-lh-filter="all">${esc(labels.fAll)}</button>
          <button type="button" class="btn btn-outline-sm" data-lh-filter="red">${labels.fRed}</button>
          <button type="button" class="btn btn-outline-sm" data-lh-filter="yellow">${labels.fYellow}</button>
          <button type="button" class="btn btn-outline-sm" data-lh-filter="green">${labels.fGreen}</button>
          <button type="button" class="btn btn-outline-sm" id="btn-lh-export-csv">Export CSV</button>
          <button type="button" class="btn btn-outline-sm" id="btn-lh-export-json">Export JSON</button>
        </div>
      </div>
    `;

    const csvBtn = document.getElementById("btn-lh-export-csv");
    if (csvBtn) {
      csvBtn.addEventListener("click", function () {
        const hdr = ["generated_utc", "generated_local", "target_local", "level", "color", "transition", "precip_1h_median_mm", "cehq_046502_m"];
        const rows = ALL_EVENTS.map(function (ev) {
          return hdr.map(function (k) {
            return '"' + String(ev[k] ?? "").replace(/"/g, '""') + '"';
          }).join(",");
        });
        const blob = new Blob([hdr.join(",") + "\n" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "veille-locke-head-historique.csv";
        a.click();
      });
    }
    const jsonBtn = document.getElementById("btn-lh-export-json");
    if (jsonBtn) {
      jsonBtn.addEventListener("click", function () {
        const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), events: ALL_EVENTS }, null, 2)], { type: "application/json;charset=utf-8;" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "veille-locke-head-historique.json";
        a.click();
      });
    }

    box.querySelectorAll("[data-lh-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ACTIVE_FILTER = btn.getAttribute("data-lh-filter") || "all";
        CURRENT_PAGE = 1;
        renderHistoryRows();
      });
    });
  }

  function renderPagination(totalItems, totalPages) {
    const pag = document.getElementById("lockehead-pagination");
    if (!pag) return;
    if (totalItems === 0) {
      pag.innerHTML = "";
      return;
    }
    const labels = LANG === "en" ? {
      prev: "← Previous",
      next: "Next →",
      info: SHOW_ALL_ROWS ? `Showing all ${totalItems} entries` : `Page ${CURRENT_PAGE} / ${totalPages} (${totalItems} entries · ${PAGE_SIZE}/page)`,
      toggle: SHOW_ALL_ROWS ? `Show ${PAGE_SIZE}/page` : `Show all (${totalItems})`
    } : LANG === "es" ? {
      prev: "← Anterior",
      next: "Siguiente →",
      info: SHOW_ALL_ROWS ? `Mostrando todos los ${totalItems} registros` : `Página ${CURRENT_PAGE} / ${totalPages} (${totalItems} registros · ${PAGE_SIZE}/pág.)`,
      toggle: SHOW_ALL_ROWS ? `Ver ${PAGE_SIZE}/pág.` : `Ver todos (${totalItems})`
    } : {
      prev: "← Précédent",
      next: "Suivant →",
      info: SHOW_ALL_ROWS ? `Affichage complet (${totalItems} entrées)` : `Page ${CURRENT_PAGE} / ${totalPages} (${totalItems} entrées · ${PAGE_SIZE}/page)`,
      toggle: SHOW_ALL_ROWS ? `Revenir à ${PAGE_SIZE}/page` : `Tout afficher (${totalItems})`
    };

    pag.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;font-size:0.84rem;">
        <span style="color:var(--text-muted,#475569);font-weight:600;">${esc(labels.info)}</span>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${!SHOW_ALL_ROWS && totalPages > 1 ? `<button type="button" class="btn btn-outline-sm" data-lh-page="prev" ${CURRENT_PAGE <= 1 ? "disabled" : ""}>${esc(labels.prev)}</button>` : ""}
          ${!SHOW_ALL_ROWS && totalPages > 1 ? `<button type="button" class="btn btn-outline-sm" data-lh-page="next" ${CURRENT_PAGE >= totalPages ? "disabled" : ""}>${esc(labels.next)}</button>` : ""}
          ${totalItems > PAGE_SIZE ? `<button type="button" class="btn btn-outline-sm" data-lh-page="toggle">${esc(labels.toggle)}</button>` : ""}
        </div>
      </div>
    `;

    pag.querySelectorAll("[data-lh-page]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const act = btn.getAttribute("data-lh-page");
        if (act === "prev" && CURRENT_PAGE > 1) CURRENT_PAGE -= 1;
        else if (act === "next" && CURRENT_PAGE < totalPages) CURRENT_PAGE += 1;
        else if (act === "toggle") {
          SHOW_ALL_ROWS = !SHOW_ALL_ROWS;
          CURRENT_PAGE = 1;
        }
        renderHistoryRows();
      });
    });
  }

  function renderHistoryRows() {
    const tbody = document.getElementById("lockehead-history-body");
    if (!tbody) return;
    const filtered = ALL_EVENTS.filter(function (ev) {
      if (ACTIVE_FILTER === "red") return ev.color === "red";
      if (ACTIVE_FILTER === "yellow") return ev.color === "yellow";
      if (ACTIVE_FILTER === "green") return ev.color === "green" || levelToScore(ev.level || ev.color) === 0;
      return true;
    }).slice().reverse();

    if (!filtered.length) {
      const emptyMsg = LANG === "en" ? "No bulletins in this category yet." : LANG === "es" ? "Aún no hay boletines en esta categoría." : "Aucun bulletin dans cette catégorie pour le moment.";
      tbody.innerHTML = `<tr><td colspan="6" style="padding:14px;color:var(--text-muted,#64748b);font-size:0.86rem;">${esc(emptyMsg)}</td></tr>`;
      renderPagination(0, 1);
      return;
    }

    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (CURRENT_PAGE > totalPages) CURRENT_PAGE = totalPages;
    const startIdx = SHOW_ALL_ROWS ? 0 : (CURRENT_PAGE - 1) * PAGE_SIZE;
    const events = SHOW_ALL_ROWS ? filtered : filtered.slice(startIdx, startIdx + PAGE_SIZE);
    renderPagination(filtered.length, totalPages);

    tbody.innerHTML = events.map(function (ev) {
      const c = badgeColor(ev.level);
      const lvlHtml = (I18N.levelLabels && I18N.levelLabels[ev.level]) || esc(ev.level);
      const transName = (I18N.transitionLabels && I18N.transitionLabels[ev.transition]) || ev.transition;
      const noSpillLabel = ev.field_outcome === "NO_SPILL"
        ? (LANG === "en" ? "No visible discharge on site" : LANG === "es" ? "Sin vertido visible en terreno" : "Aucun rejet visible sur place")
        : "";
      const verifiedHref = ev.verified_url || "";
      const verifiedLabel = LANG === "en" ? "Verified observation" : LANG === "es" ? "Observación verificada" : "Observation vérifiée";
      const verifiedBadge = verifiedHref
        ? `<div style="margin-top:4px;font-size:0.75rem;"><a href="${esc(verifiedHref)}" style="color:#047857;font-weight:700;text-decoration:underline;">${esc(verifiedLabel)} →</a></div>`
        : "";
      const outcomeBadge = (noSpillLabel
        ? `<div style="font-size:0.74rem;margin-top:4px;color:#047857;font-weight:700;">${svgDot("#10b981")}${esc(noSpillLabel)}</div>`
        : "") + verifiedBadge;
      const m = ev.models || {};
      const keys = Object.keys(m);
      const redCount = keys.filter(function (k) { return String(m[k].vote || "").includes("ROUGE"); }).length;
      const yellowCount = keys.filter(function (k) { return String(m[k].vote || "").includes("JAUNE"); }).length;
      const plainConsensus = I18N.consensusFmt ? I18N.consensusFmt(redCount, yellowCount, keys.length) : "";
      const modelSummary = keys.map(function (k) {
        const item = m[k];
        const mLabel = (I18N.modelNames && I18N.modelNames[k]) || k;
        const vLabel = (I18N.voteLabels && I18N.voteLabels[item.vote]) || item.vote;
        return `${esc(mLabel)}: ${esc(vLabel)} (24h=${esc(item.h24)}mm, 72h=${esc(item.h72)}mm)`;
      }).join("<br>");
      return `
        <tr style="border-bottom:1px solid var(--border,#e2e8f0);">
          <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${esc(ev.generated_local)}</td>
          <td style="padding:10px;white-space:nowrap;font-size:0.84rem;"><strong>${esc(ev.target_local)}</strong></td>
          <td style="padding:10px;font-size:0.84rem;">
            <span style="display:inline-block;padding:3px 8px;border-radius:6px;background:${c.bg};border:1px solid ${c.border};color:${c.text};font-weight:700;">${lvlHtml}</span>
            <div style="font-size:0.78rem;margin-top:4px;color:var(--text-muted,#475569);">${esc(transName)}</div>
            ${outcomeBadge}
          </td>
          <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${ev.precip_1h_median_mm != null ? `${esc(ev.precip_1h_median_mm)} mm/h` : "—"}${ev.temp_air_c != null ? `<br><small style="color:var(--text-muted,#64748b);">${esc(ev.temp_air_c)} °C</small>` : ""}</td>
          <td style="padding:10px;font-size:0.82rem;line-height:1.45;">
            <strong>${esc(plainConsensus)}</strong>
            <details style="margin-top:4px;font-size:0.76rem;color:var(--text-muted,#64748b);">
              <summary style="cursor:pointer;">${esc(I18N.detailsTech)}</summary>
              <div style="margin-top:4px;">${modelSummary}</div>
            </details>
          </td>
          <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${ev.cehq_046502_m ? `<strong>${esc(ev.cehq_046502_m)} m</strong>` : "n/d"}${ev.cehq_delta_3h_m != null ? `<br><small>${ev.cehq_delta_3h_m >= 0 ? "+" : ""}${esc(ev.cehq_delta_3h_m)} m (3 h)</small>` : ""}</td>
        </tr>
      `;
    }).join("");
  }

  function levelToScore(level) {
    const u = String(level || "").toUpperCase();
    if (u.includes("ROUGE") || u.includes("RENFORCEE") || u === "RED") return 2;
    if (u.includes("JAUNE") || u.includes("METEO") || u === "YELLOW") return 1;
    return 0;
  }

  function scoreColor(score) {
    if (score === 2) return "#ef4444";
    if (score === 1) return "#f59e0b";
    return "#10b981";
  }

  function renderTimelineChart(data, liveData) {
    const box = document.getElementById("lockehead-chart-box");
    if (!box || IS_COMPACT) return;
    LAST_CHART_ARGS = [data, liveData];
    const eventsAll = (data && data.events) || [];
    const nowMs = Date.now();
    const cutoff = CHART_RANGE === "24h" ? nowMs - 86400000 : CHART_RANGE === "7d" ? nowMs - 7 * 86400000 : 0;
    const events = cutoff ? eventsAll.filter(function (ev) {
      const ts = Date.parse(ev.generated_utc || "") || 0;
      return ts >= cutoff;
    }) : eventsAll;
    const points = events.map(function (ev) {
      const score = levelToScore(ev.level || ev.color);
      const transName = (I18N.transitionLabels && I18N.transitionLabels[ev.transition]) || ev.transition || "";
      const lvlText = score === 2 ? (LANG === "en" ? "Red" : LANG === "es" ? "Rojo" : "Rouge")
        : score === 1 ? (LANG === "en" ? "Yellow" : LANG === "es" ? "Amarillo" : "Jaune")
        : (LANG === "en" ? "Green" : LANG === "es" ? "Verde" : "Vert");
      const ts = Date.parse(ev.generated_utc || "") || null;
      return {
        ts: ts,
        score: score,
        rain: ev.precip_1h_median_mm != null ? Number(ev.precip_1h_median_mm) : 0,
        cehq: ev.cehq_046502_m != null ? Number(ev.cehq_046502_m) : null,
        date: formatHumanDate(ev.generated_utc || ev.generated_local),
        lvlText: lvlText,
        detail: `${formatHumanDate(ev.generated_utc || ev.generated_local)} · ${lvlText}${transName ? " (" + transName + ")" : ""}${ev.precip_1h_median_mm != null ? " · " + ev.precip_1h_median_mm + " mm/h" : ""}${ev.cehq_046502_m != null ? " · CEHQ " + ev.cehq_046502_m + " m" : ""}`
      };
    });

    if (liveData) {
      const cur = liveData.current_hour || {};
      const hi = liveData.highest_alert || null;
      const lvl = hi ? hi.level : (cur.level || "AUCUNE");
      const score = levelToScore(lvl);
      const lvlText = score === 2 ? (LANG === "en" ? "Red" : LANG === "es" ? "Rojo" : "Rouge")
        : score === 1 ? (LANG === "en" ? "Yellow" : LANG === "es" ? "Amarillo" : "Jaune")
        : (LANG === "en" ? "Green" : LANG === "es" ? "Verde" : "Vert");
      const liveTag = LANG === "en" ? "Live now" : LANG === "es" ? "En directo" : "En direct";
      const liveTs = Date.parse(liveData.updated_at || "") || Date.now();
      points.push({
        ts: liveTs,
        score: score,
        rain: cur.precip_1h != null ? Number(cur.precip_1h) : 0,
        cehq: liveData.cehq_046502_m != null ? Number(liveData.cehq_046502_m) : null,
        date: liveTag,
        lvlText: lvlText,
        detail: `${liveTag} (${formatHumanDate(liveData.updated_at)}) · ${lvlText}${cur.precip_1h != null ? " · " + cur.precip_1h + " mm/h" : ""}`
      });
    }

    if (points.length < 2) {
      box.innerHTML = "";
      return;
    }

    const W = 760;
    const H = 200;
    const padL = 78;
    const padR = 26;
    const padT = 22;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yFor = function (s) {
      if (s === 2) return padT + plotH * 0.16;
      if (s === 1) return padT + plotH * 0.50;
      return padT + plotH * 0.84;
    };

    const validTs = points.map(function (p) { return p.ts; }).filter(function (v) { return typeof v === "number" && isFinite(v); });
    const minTs = validTs.length >= 2 ? Math.min.apply(null, validTs) : 0;
    const maxTs = validTs.length >= 2 ? Math.max.apply(null, validTs) : 0;
    const spanTs = maxTs - minTs;

    const xFor = function (p, i) {
      if (spanTs > 0 && typeof p.ts === "number" && isFinite(p.ts)) {
        return padL + ((p.ts - minTs) / spanTs) * plotW;
      }
      return padL + (i / (points.length - 1)) * plotW;
    };

    const coords = points.map(function (p, i) {
      return { x: xFor(p, i), y: yFor(p.score), p: p };
    });

    // Step-after (palier horizontal par durée réelle + transition verticale discrète)
    const segments = [];
    for (let i = 0; i < coords.length - 1; i++) {
      const a = coords[i];
      const b = coords[i + 1];
      const palierCol = scoreColor(a.p.score);
      segments.push(`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${a.y.toFixed(1)}" stroke="${palierCol}" stroke-width="3.5" stroke-linecap="butt"/>`);
      if (Math.abs(b.y - a.y) > 0.5) {
        segments.push(`<line x1="${b.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="2 2"/>`);
      }
    }

    // Barres bleues de pluie (mm/h) en bas du graphique
    const maxRain = Math.max(5, Math.max.apply(null, coords.map(function (c) { return c.p.rain || 0; })));
    const rainBars = coords.map(function (c) {
      if (!c.p.rain || c.p.rain <= 0) return "";
      const bh = Math.max(3, (c.p.rain / maxRain) * (plotH * 0.28));
      const by = padT + plotH - bh;
      return `<rect x="${(c.x - 4).toFixed(1)}" y="${by.toFixed(1)}" width="8" height="${bh.toFixed(1)}" rx="2" fill="rgba(59,130,246,0.35)"><title>${esc(c.p.rain + " mm/h")}</title></rect>`;
    }).join("");

    // Courbe bleue foncée du niveau Rivière aux Chiens (CEHQ 046502) si >= 2 mesures
    const cehqPts = coords.filter(function (c) { return typeof c.p.cehq === "number" && isFinite(c.p.cehq); });
    let cehqLine = "";
    if (cehqPts.length >= 2) {
      const vals = cehqPts.map(function (c) { return c.p.cehq; });
      const minC = Math.min.apply(null, vals);
      const maxC = Math.max.apply(null, vals);
      const spanC = Math.max(0.05, maxC - minC);
      const poly = cehqPts.map(function (c) {
        const cy = padT + plotH * 0.92 - ((c.p.cehq - minC) / spanC) * (plotH * 0.32);
        return `${c.x.toFixed(1)},${cy.toFixed(1)}`;
      }).join(" ");
      cehqLine = `<polyline points="${poly}" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="5 3" opacity="0.85"/>`;
    }

    let lastDotX = -Infinity;
    let lastDotScore = null;
    const dots = coords.map(function (c, idx) {
      const isEdge = idx === 0 || idx === coords.length - 1;
      const sameLevel = c.p.score === lastDotScore;
      if (!isEdge && sameLevel && Math.abs(c.x - lastDotX) < 10) return "";
      lastDotX = c.x;
      lastDotScore = c.p.score;
      const col = scoreColor(c.p.score);
      return `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5.5" fill="${col}" stroke="#ffffff" stroke-width="2" style="cursor:pointer;" data-lh-pt="${idx}"><title>${esc(c.p.detail)}</title></circle>`;
    }).join("");

    const t = LANG === "en" ? {
      title: "Level Evolution Chart (Rise & Drop: Red / Yellow / Green)",
      sub: "Tracks when runoff conditions escalate or drop back toward normal (hover or tap a point for details).",
      red: "Red",
      yellow: "Yellow",
      green: "Green",
      rise: "Escalation",
      drop: "Drop / easing",
      rain: "Forecast rain",
      river: "River level"
    } : LANG === "es" ? {
      title: "Gráfico de evolución de nivel (subida y bajada: Rojo / Amarillo / Verde)",
      sub: "Muestra cuándo las condiciones suben o bajan hacia la normalidad (pase o toque un punto para ver el detalle).",
      red: "Rojo",
      yellow: "Amarillo",
      green: "Verde",
      rise: "Subida",
      drop: "Bajada / calma",
      rain: "Lluvia prevista",
      river: "Nivel del río"
    } : {
      title: "Graphique d'évolution du niveau (montée et baisse : Rouge / Jaune / Vert)",
      sub: "Permet de voir quand les conditions montent ou redescendent vers le vert (survolez ou touchez un point).",
      red: "Rouge",
      yellow: "Jaune",
      green: "Vert",
      rise: "Montée",
      drop: "Baisse / retour au calme",
      rain: "Pluie prévue",
      river: "Niveau de la rivière"
    };

    const firstDate = points[0].date;
    const lastDate = points[points.length - 1].date;
    const lastDetail = points[points.length - 1].detail;

    const zoomBtnsHtml = [
      { id: "24h", label: "24 h" },
      { id: "7d", label: LANG === "en" ? "7 days" : LANG === "es" ? "7 días" : "7 jours" },
      { id: "all", label: LANG === "en" ? "All history" : LANG === "es" ? "Todo" : "Tout l'historique" }
    ].map(function (b) {
      const active = CHART_RANGE === b.id;
      return `<button type="button" data-chart-range="${b.id}" class="btn btn-outline-sm" style="font-size:0.75rem;padding:3px 9px;${active ? "background:#0f766e;color:#fff;border-color:#0f766e;" : ""}">${esc(b.label)}</button>`;
    }).join("");

    box.innerHTML = `
      <div style="border:1px solid var(--border,#e2e8f0);border-radius:12px;background:var(--panel-solid,#fff);padding:14px 16px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <div>
            <div style="font-size:0.95rem;font-weight:800;color:var(--text,#0f172a);">${esc(t.title)}</div>
            <div style="font-size:0.8rem;color:var(--text-muted,#475569);">${esc(t.sub)}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            ${zoomBtnsHtml}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:0.76rem;font-weight:700;">
            <span style="color:#b91c1c;">${svgDot("#ef4444")}${esc(t.rise)}</span>
            <span style="color:#047857;">${svgDot("#10b981")}${esc(t.drop)}</span>
            <span style="color:#2563eb;">${svgDot("rgba(59,130,246,0.65)")}${esc(t.rain)}</span>
            <span style="color:#1d4ed8;">--- ${esc(t.river)}</span>
          </div>
        </div>
        <svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t.title)}" style="display:block;height:auto;max-height:220px;">
          <rect x="${padL}" y="${padT}" width="${plotW}" height="${(plotH * 0.33).toFixed(1)}" fill="rgba(239,68,68,0.08)" rx="4"/>
          <rect x="${padL}" y="${(padT + plotH * 0.33).toFixed(1)}" width="${plotW}" height="${(plotH * 0.34).toFixed(1)}" fill="rgba(245,158,11,0.08)"/>
          <rect x="${padL}" y="${(padT + plotH * 0.67).toFixed(1)}" width="${plotW}" height="${(plotH * 0.33).toFixed(1)}" fill="rgba(16,185,129,0.08)" rx="4"/>
          <text x="${padL - 10}" y="${(yFor(2) + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#b91c1c">${esc(t.red)}</text>
          <text x="${padL - 10}" y="${(yFor(1) + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#b45309">${esc(t.yellow)}</text>
          <text x="${padL - 10}" y="${(yFor(0) + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#047857">${esc(t.green)}</text>
          <line x1="${padL}" y1="${yFor(2).toFixed(1)}" x2="${W - padR}" y2="${yFor(2).toFixed(1)}" stroke="rgba(239,68,68,0.22)" stroke-dasharray="4 4"/>
          <line x1="${padL}" y1="${yFor(1).toFixed(1)}" x2="${W - padR}" y2="${yFor(1).toFixed(1)}" stroke="rgba(245,158,11,0.25)" stroke-dasharray="4 4"/>
          <line x1="${padL}" y1="${yFor(0).toFixed(1)}" x2="${W - padR}" y2="${yFor(0).toFixed(1)}" stroke="rgba(16,185,129,0.25)" stroke-dasharray="4 4"/>
          ${rainBars}
          ${cehqLine}
          ${segments.join("")}
          ${dots}
          <text x="${padL}" y="${H - 8}" text-anchor="start" font-size="10.5" fill="#64748b">${esc(firstDate)}</text>
          <text x="${W - padR}" y="${H - 8}" text-anchor="end" font-size="10.5" font-weight="700" fill="#0f172a">${esc(lastDate)}</text>
        </svg>
        <div id="lockehead-chart-detail" style="margin-top:8px;font-size:0.8rem;color:var(--text-muted,#475569);background:rgba(15,23,42,0.03);padding:6px 10px;border-radius:6px;">${esc(lastDetail)}</div>
      </div>
    `;

    const detailEl = document.getElementById("lockehead-chart-detail");
    if (detailEl) {
      box.querySelectorAll("[data-lh-pt]").forEach(function (el) {
        const update = function () {
          const idx = Number(el.getAttribute("data-lh-pt"));
          if (points[idx]) detailEl.textContent = points[idx].detail;
        };
        el.addEventListener("mouseenter", update);
        el.addEventListener("click", update);
      });
    }
  }

  function renderHeatmap(data) {
    const box = document.getElementById("lockehead-heatmap-box");
    if (!box) return;
    const events = (data && data.events) || [];
    const byDay = {};
    events.forEach(function (ev) {
      const iso = String(ev.generated_utc || ev.generated_local || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
      const sc = levelToScore(ev.level || ev.color);
      if (byDay[iso] == null || sc > byDay[iso]) byDay[iso] = sc;
    });

    const today = new Date();
    const cells = [];
    for (let d = 29; d >= 0; d--) {
      const dt = new Date(today.getTime() - d * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const sc = byDay[iso];
      const bg = sc === 2 ? "#ef4444" : sc === 1 ? "#f59e0b" : sc === 0 ? "#10b981" : "rgba(148,163,184,0.22)";
      const lbl = sc === 2 ? "Rouge" : sc === 1 ? "Jaune" : sc === 0 ? "Vert" : "Sans alerte";
      cells.push(`<div title="${esc(iso + " : " + lbl)}" style="width:16px;height:16px;border-radius:4px;background:${bg};" aria-label="${esc(iso + " " + lbl)}"></div>`);
    }
    const title = LANG === "en" ? "30-Day Activity Calendar (Heatmap)" : LANG === "es" ? "Calendario de 30 días (Heatmap)" : "Calendrier des 30 derniers jours (Heatmap)";
    box.innerHTML = `
      <div style="border:1px solid var(--border,#e2e8f0);border-radius:12px;background:var(--panel-solid,#fff);padding:12px 16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div style="font-size:0.88rem;font-weight:800;">${esc(title)}</div>
          <div style="font-size:0.78rem;color:var(--text-muted,#64748b);">${esc(LANG === "en" ? "1 square = 1 day (hover for date & max level)" : LANG === "es" ? "1 cuadro = 1 día (pase el cursor para ver la fecha)" : "1 carré = 1 jour (survolez pour voir la date et le niveau)")}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;">${cells.join("")}</div>
      </div>
    `;
  }

  function liveToHistoryEvent(live) {
    if (!live || (!live.updated_at && !live.genere_le_utc)) return null;
    const isoUtc = String(live.updated_at || live.genere_le_utc);
    const statut = String(live.statut || (live.highest_alert && live.highest_alert.level) || (live.current_hour && live.current_hour.level) || "PAS_DE_SIGNAL_SELON_HEURISTIQUE");
    const color = (statut.includes("RENFORCEE") || statut.includes("ROUGE") || statut.includes("SOL"))
      ? "red"
      : (statut.includes("SURVEILLANCE") || statut.includes("JAUNE")) ? "yellow" : "green";
    const hi = live.highest_alert || live.current_hour || {};
    let genLocal = "";
    try {
      genLocal = new Date(isoUtc).toLocaleString("sv-SE", { timeZone: "America/Toronto" });
    } catch (_) {
      genLocal = isoUtc.slice(0, 19).replace("T", " ");
    }
    return {
      generated_utc: isoUtc,
      generated_local: genLocal,
      target_local: hi.time || "",
      level: statut,
      color: color,
      transition: (live.notification && live.notification.email_envoye) ? "NOUVELLE_ALERTE" : "DIRECT_WORKER",
      precip_1h_median_mm: hi.precip_1h != null ? hi.precip_1h : null,
      temp_air_c: hi.temp_c != null ? hi.temp_c : null,
      cehq_046502_m: live.cehq_046502_m != null ? live.cehq_046502_m : null,
      models: live.models || {}
    };
  }

  async function renderHistory() {
    const tbody = document.getElementById("lockehead-history-body");
    if (!tbody) return;
    try {
      const qs = "?_t=" + Date.now();
      const [histRes, dynRes, liveData] = await Promise.all([
        fetch("/data/locke-head-history.json" + qs, { cache: "no-store" }),
        fetch("/api/locke-head-history" + qs, { cache: "no-store" }).catch(function () { return null; }),
        fetchLiveAlert(true).catch(function () { return null; })
      ]);
      if (!histRes.ok) throw new Error("HTTP " + histRes.status);
      const data = await histRes.json();
      const dynData = dynRes && dynRes.ok ? await dynRes.json() : null;

      const baseEvents = Array.isArray(data.events) ? data.events : [];
      const dynEvents = dynData && Array.isArray(dynData.events) ? dynData.events : [];
      const liveEvent = liveToHistoryEvent(liveData);
      const allRaw = baseEvents.concat(dynEvents).concat(liveEvent ? [liveEvent] : []);
      const seen = new Set();
      const merged = [];
      allRaw.forEach(function (ev) {
        const key = String(ev.generated_utc || ev.generated_local || "");
        if (key && seen.has(key)) return;
        if (key) seen.add(key);
        merged.push(ev);
      });
      merged.sort(function (a, b) {
        const ta = Date.parse(a.generated_utc || "") || 0;
        const tb = Date.parse(b.generated_utc || "") || 0;
        return ta - tb;
      });
      data.events = merged;

      ALL_EVENTS = merged;
      renderForecastFuture(data, liveData);
      renderReliability(data);
      renderTimelineChart(data, liveData);
      renderHeatmap(data);
      renderHistoryRows();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding:12px;">Erreur de chargement : ${esc(err.message)}</td></tr>`;
    }
  }

  async function sendLocalNotification(title, body) {
    try {
      if ("serviceWorker" in navigator) {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 1500); })
        ]);
        if (reg && reg.showNotification) {
          await reg.showNotification(title, {
            body: body,
            icon: "/favicon.svg",
            tag: "lockehead-alert-only",
            data: { url: "/veille-locke-head.html" }
          });
          return;
        }
      }
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, { body: body, tag: "lockehead-alert-only" });
      }
    } catch (_) {}
  }

  function maybeNotifyNewAlert(data) {
    try {
      if (localStorage.getItem(PUSH_KEY) !== "1") return;
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const key = data && data.last_alert_key;
      if (!key) return;
      const prev = localStorage.getItem(LAST_KEY);
      if (prev && prev !== key) {
        sendLocalNotification(
          "Veille Locke Head : mise à jour",
          "Nouveau bulletin hydro-météorologique disponible sur williamguindon.me/veille-locke-head."
        );
      }
      localStorage.setItem(LAST_KEY, key);
    } catch (_) {}
  }

  function initPushButton() {
    const btn = document.getElementById("btn-lockehead-push");
    const status = document.getElementById("lockehead-push-status");
    if (!btn) return;

    function refreshLabel() {
      const enabled = localStorage.getItem(PUSH_KEY) === "1" && ("Notification" in window) && Notification.permission === "granted";
      btn.innerHTML = enabled ? I18N.pushOn : I18N.pushOff;
      btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    }

    refreshLabel();
    btn.addEventListener("click", async function () {
      if (!("Notification" in window)) {
        if (status) status.textContent = I18N.pushUnsupported;
        return;
      }
      if (localStorage.getItem(PUSH_KEY) === "1" && Notification.permission === "granted") {
        localStorage.setItem(PUSH_KEY, "0");
        refreshLabel();
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        if (status) status.textContent = I18N.pushDenied;
        refreshLabel();
        return;
      }
      localStorage.setItem(PUSH_KEY, "1");
      refreshLabel();
      if (status) status.textContent = I18N.pushTestBody;
      await sendLocalNotification(I18N.pushTestTitle, I18N.pushTestBody);
    });
  }

  function applyNightModeAuto() {
    try {
      const saved = localStorage.getItem("wg_theme") || localStorage.getItem("theme");
      if (saved === "light") {
        document.documentElement.setAttribute("data-theme", "light");
        document.documentElement.classList.remove("dark");
        return;
      }
      if (saved === "dark" || (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
        document.documentElement.setAttribute("data-theme", "dark");
        document.documentElement.classList.add("dark");
      }
    } catch (_) {}
  }

  document.addEventListener("DOMContentLoaded", function () {
    applyNightModeAuto();
    applyEmbedMode();
    if (IS_COMPACT) {
      document.querySelectorAll('[data-hide-on-compact="true"]').forEach(function (el) { el.style.display = "none"; });
      const fb = document.getElementById("lockehead-future-box");
      if (fb) fb.style.display = "none";
      const cb = document.getElementById("lockehead-chart-box");
      if (cb) cb.style.display = "none";
    }
    const chartBox = document.getElementById("lockehead-chart-box");
    if (chartBox) {
      chartBox.addEventListener("click", function (e) {
        const btn = e.target && e.target.closest ? e.target.closest("[data-chart-range]") : null;
        if (btn && LAST_CHART_ARGS) {
          CHART_RANGE = btn.getAttribute("data-chart-range") || "all";
          renderTimelineChart(LAST_CHART_ARGS[0], LAST_CHART_ARGS[1]);
        }
      });
    }
    const printBtn = document.getElementById("btn-lockehead-print");
    if (printBtn) {
      printBtn.addEventListener("click", function () { window.print(); });
    }
    let deferredPrompt = null;
    const installBtn = document.getElementById("btn-lockehead-install");
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) installBtn.style.display = "inline-flex";
    });
    if (installBtn) {
      installBtn.addEventListener("click", async function () {
        if (deferredPrompt) {
          deferredPrompt.prompt();
          await deferredPrompt.userChoice.catch(function () {});
          deferredPrompt = null;
        } else {
          window.alert(LANG === "en"
            ? "To install on mobile: tap Share (iOS) or Menu ⋮ (Android) → Add to Home Screen."
            : LANG === "es"
              ? "Para instalar en móvil: toca Compartir (iOS) o Menú ⋮ (Android) → Añadir a pantalla de inicio."
              : "Sur mobile : touchez Partager (iPhone/Safari) ou Menu ⋮ (Android/Chrome) → Sur l'écran d'accueil.");
        }
      });
    }
    const baEl = document.getElementById("lockehead-before-after");
    const CIBeforeAfterCtor = (typeof window.CIBeforeAfter === "function")
      ? window.CIBeforeAfter
      : (window.CIBeforeAfter && (window.CIBeforeAfter.CIBeforeAfter || window.CIBeforeAfter.default));
    if (baEl && typeof CIBeforeAfterCtor === "function") {
      try {
        new CIBeforeAfterCtor("#lockehead-before-after", {
          beforeSrc: "/assets/media/lockehead-avant-clair.jpg",
          afterSrc: "/assets/media/lockehead-apres-laiteux.jpg",
          mode: "hover",
          zoom: true,
          handleStyle: "circle"
        });
      } catch (_) {}
    }
    const copyEmbedBtn = document.getElementById("btn-copy-embed");
    if (copyEmbedBtn) {
      copyEmbedBtn.addEventListener("click", async function () {
        const embedUrl = `https://williamguindon.me/${LANG === "en" ? "en/" : LANG === "es" ? "es/" : ""}veille-locke-head.html?embed=1`;
        let copied = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(embedUrl);
            copied = true;
          }
        } catch (_) {}
        if (!copied) {
          try {
            const ta = document.createElement("textarea");
            ta.value = embedUrl;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            copied = document.execCommand("copy");
            document.body.removeChild(ta);
          } catch (_) {}
        }
        if (copied) {
          copyEmbedBtn.innerHTML = SVG_CHECK + (LANG === "en" ? "Embed URL copied!" : LANG === "es" ? "¡URL embed copiada!" : "URL d'intégration copiée !");
        } else {
          window.prompt("URL :", embedUrl);
        }
      });
    }
    initPushButton();
    renderLive(true);
    renderHistory();

    function refreshNow() {
      if (document.hidden) return;
      renderLive(true);
      renderHistory();
    }
    setInterval(refreshNow, 60000);
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) refreshNow();
    });
  });
})();
