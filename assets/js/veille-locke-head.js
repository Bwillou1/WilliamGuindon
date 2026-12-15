(function () {
  "use strict";

  const LANG = (document.documentElement.lang || "fr").toLowerCase().slice(0, 2);
  const PUSH_KEY = "wg_lockehead_push_enabled";
  const LAST_KEY = "wg_lockehead_last_seen_alert";

  const I18N = {
    fr: {
      levelLabels: {
        AUCUNE: "AUCUNE ALERTE",
        JAUNE: "🟡 SURVEILLANCE MÉTÉO (JAUNE)",
        SURVEILLANCE_METEO: "🟡 SURVEILLANCE MÉTÉO (JAUNE)",
        ROUGE: "🔴 SURVEILLANCE RENFORCÉE (ROUGE)",
        SURVEILLANCE_RENFORCEE: "🔴 SURVEILLANCE RENFORCÉE (ROUGE)"
      },
      updated: "Dernière mise à jour du capteur public",
      currentHour: "Heure courante",
      nextPeak: "Prochain créneau ciblé",
      precip1h: "Pluie / précip. 1 h",
      precip24h: "Cumul 24 h / 3 j",
      temp: "Air / Sol",
      cehq: "Station CEHQ 046502 (Rivière aux Chiens)",
      nonePeak: "Aucun créneau au-dessus des seuils sur les prochaines 24 h",
      pushOn: "✅ Notifications Push Locke Head activées (canal séparé)",
      pushOff: "🔔 Activer les notifications Push Locke Head (séparées)",
      pushDenied: "Notifications bloquées par votre navigateur (autorisez-les dans les réglages).",
      pushUnsupported: "Votre navigateur ne supporte pas les notifications Web Push.",
      pushTestTitle: "Veille Locke Head — Canal séparé activé",
      pushTestBody: "Vous recevrez uniquement les alertes hydro-météorologiques Locke Head lors d'une mise à jour.",
      colGen: "Généré (HNE)",
      colTarget: "Créneau visé",
      colLevel: "Niveau",
      colRain: "1 h médiane",
      colModels: "Votes modèles (24 h / 72 h)",
      colCehq: "CEHQ 046502"
    },
    en: {
      levelLabels: {
        AUCUNE: "NO ALERT",
        JAUNE: "🟡 WEATHER WATCH (YELLOW)",
        SURVEILLANCE_METEO: "🟡 WEATHER WATCH (YELLOW)",
        ROUGE: "🔴 HEIGHTENED WATCH (RED)",
        SURVEILLANCE_RENFORCEE: "🔴 HEIGHTENED WATCH (RED)"
      },
      updated: "Last public feed update",
      currentHour: "Current hour",
      nextPeak: "Next targeted window",
      precip1h: "1h precip.",
      precip24h: "24h / 3d total",
      temp: "Air / Soil",
      cehq: "CEHQ 046502 (Rivière aux Chiens)",
      nonePeak: "No window above thresholds in the next 24h",
      pushOn: "✅ Locke Head Push notifications enabled (separate channel)",
      pushOff: "🔔 Enable Locke Head Push notifications (separate)",
      pushDenied: "Notifications are blocked by your browser settings.",
      pushUnsupported: "Your browser does not support Web Push notifications.",
      pushTestTitle: "Locke Head Watch — Separate channel enabled",
      pushTestBody: "You will only receive Locke Head hydro-meteorological watch alerts on updates.",
      colGen: "Generated (EST)",
      colTarget: "Target window",
      colLevel: "Level",
      colRain: "1h median",
      colModels: "Model votes (24h / 72h)",
      colCehq: "CEHQ 046502"
    },
    es: {
      levelLabels: {
        AUCUNE: "SIN ALERTA",
        JAUNE: "🟡 VIGILANCIA METEO (AMARILLA)",
        SURVEILLANCE_METEO: "🟡 VIGILANCIA METEO (AMARILLA)",
        ROUGE: "🔴 VIGILANCIA REFORZADA (ROJA)",
        SURVEILLANCE_RENFORCEE: "🔴 VIGILANCIA REFORZADA (ROJA)"
      },
      updated: "Última actualización pública",
      currentHour: "Hora actual",
      nextPeak: "Próxima franja prevista",
      precip1h: "Precip. 1 h",
      precip24h: "Acumulado 24 h / 3 d",
      temp: "Aire / Suelo",
      cehq: "Estación CEHQ 046502 (Rivière aux Chiens)",
      nonePeak: "Ninguna franja sobre los umbrales en las próximas 24 h",
      pushOn: "✅ Notificaciones Push Locke Head activadas (canal separado)",
      pushOff: "🔔 Activar notificaciones Push Locke Head (separadas)",
      pushDenied: "Notificaciones bloqueadas por el navegador.",
      pushUnsupported: "Su navegador no admite notificaciones Web Push.",
      pushTestTitle: "Vigilancia Locke Head — Canal separado activado",
      pushTestBody: "Solo recibirá alertas hidrometeorológicas de Locke Head cuando haya cambios.",
      colGen: "Generado (EST)",
      colTarget: "Franja prevista",
      colLevel: "Nivel",
      colRain: "Mediana 1 h",
      colModels: "Votos modelos (24 h / 72 h)",
      colCehq: "CEHQ 046502"
    }
  }[LANG] || {};

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function badgeColor(level) {
    const u = String(level || "").toUpperCase();
    if (u.includes("ROUGE") || u.includes("RENFORCEE")) return { bg: "rgba(220,38,38,0.14)", border: "#ef4444", text: "#b91c1c" };
    if (u.includes("JAUNE") || u.includes("METEO")) return { bg: "rgba(245,158,11,0.16)", border: "#f59e0b", text: "#b45309" };
    return { bg: "rgba(100,116,139,0.12)", border: "#94a3b8", text: "#475569" };
  }

  async function renderLive() {
    const box = document.getElementById("lockehead-live-status");
    if (!box) return;
    try {
      const res = await fetch("/data/locke-head-alert.json?_t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const cur = data.current_hour || {};
      const hi = data.highest_alert || null;
      const lvl = hi ? hi.level : (cur.level || "AUCUNE");
      const c = badgeColor(lvl);
      const label = (I18N.levelLabels && I18N.levelLabels[lvl]) || lvl;

      box.innerHTML = `
        <div style="border:1px solid ${c.border};border-left:5px solid ${c.border};background:${c.bg};border-radius:12px;padding:18px 20px;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
            <strong style="font-size:1.1rem;color:${c.text};">${esc(label)}</strong>
            <span style="font-size:0.85rem;color:var(--text-muted,#475569);">${esc(I18N.updated)}: <code>${esc(data.updated_at)}</code></span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:12px;">
            <div style="background:var(--panel-solid,#fff);border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:10px 12px;">
              <div style="font-size:0.78rem;color:var(--text-muted,#64748b);">${esc(I18N.currentHour)} (${esc(cur.time || "—")})</div>
              <div style="font-weight:700;margin-top:4px;">${esc(cur.precip_1h ?? "—")} mm/h · ${esc(cur.temp_c ?? "—")} °C · ${esc(cur.soil_mode || "—")}</div>
            </div>
            <div style="background:var(--panel-solid,#fff);border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:10px 12px;">
              <div style="font-size:0.78rem;color:var(--text-muted,#64748b);">${esc(I18N.nextPeak)}</div>
              <div style="font-weight:700;margin-top:4px;">${hi ? esc(hi.time + " (" + hi.precip_1h + " mm/h · 24h: " + hi.precip_24h + " mm)") : esc(I18N.nonePeak)}</div>
            </div>
            <div style="background:var(--panel-solid,#fff);border:1px solid var(--border,#e2e8f0);border-radius:8px;padding:10px 12px;">
              <div style="font-size:0.78rem;color:var(--text-muted,#64748b);">${esc(I18N.precip24h)}</div>
              <div style="font-weight:700;margin-top:4px;">${esc(cur.precip_24h ?? "—")} mm / ${esc(cur.precip_3d ?? "—")} mm</div>
            </div>
          </div>
          ${hi && hi.reason ? `<p style="margin:0 0 6px;font-size:0.9rem;"><strong>Motif / Trigger:</strong> ${esc(hi.reason)}</p>` : ""}
          ${data.intervention_window_note ? `<p style="margin:0;font-size:0.86rem;color:var(--text-muted,#475569);">${esc(data.intervention_window_note)}</p>` : ""}
        </div>
      `;

      maybeNotifyNewAlert(data);
    } catch (err) {
      box.textContent = "Impossible de charger /data/locke-head-alert.json (" + err.message + ").";
    }
  }

  function renderForecastFuture(historyData, liveData) {
    const el = document.getElementById("lockehead-future-box");
    if (!el) return;
    const latest = (historyData && historyData.events && historyData.events.length)
      ? historyData.events[historyData.events.length - 1]
      : null;
    const hi = liveData && liveData.highest_alert ? liveData.highest_alert : null;

    const targetLabel = LANG === "en" ? "Next targeted window (forecast)" : LANG === "es" ? "Próxima franja prevista (pronóstico)" : "Prochain créneau anticipé (prévision)";
    const modelLabel = LANG === "en" ? "48h / 72h outlook" : LANG === "es" ? "Acumulado 48h / 72h" : "Perspectives 48 h / 72 h";
    const cehqLabel = LANG === "en" ? "Last measured gauge" : LANG === "es" ? "Último nivel medido" : "Dernier niveau mesuré";

    const items = [];
    if (latest) {
      const c = badgeColor(latest.level);
      const m = latest.models || {};
      const mLine = Object.keys(m).map(function (k) {
        return `${esc(k)}: ${esc(m[k].vote)} (48h=${esc(m[k].h48 ?? "—")}mm, 72h=${esc(m[k].h72 ?? "—")}mm)`;
      }).join(" · ");
      items.push(`
        <div style="border:1px solid ${c.border};border-left:5px solid ${c.border};background:${c.bg};border-radius:10px;padding:14px 16px;">
          <div style="font-weight:700;color:${c.text};margin-bottom:6px;">${esc(targetLabel)} : ${esc(latest.target_local)} (${esc(latest.level)})</div>
          <div style="font-size:0.88rem;line-height:1.55;margin-bottom:6px;">${esc(latest.summary)}</div>
          <div style="font-size:0.82rem;color:var(--text-muted,#475569);"><strong>${esc(modelLabel)} :</strong> ${mLine}</div>
          ${latest.cehq_046502_m ? `<div style="font-size:0.82rem;margin-top:4px;"><strong>${esc(cehqLabel)} :</strong> CEHQ 046502 = ${esc(latest.cehq_046502_m)} m</div>` : ""}
        </div>
      `);
    }
    if (hi && (!latest || hi.time !== latest.target_local)) {
      items.push(`
        <div style="border:1px solid var(--border,#e2e8f0);border-radius:10px;padding:12px 14px;background:var(--panel-solid,#fff);margin-top:10px;font-size:0.88rem;">
          <strong>24h Peak (${esc(hi.time)}) :</strong> ${esc(hi.level)} — ${esc(hi.precip_1h)} mm/h · 24h: ${esc(hi.precip_24h)} mm · ${esc(hi.reason || "")}
        </div>
      `);
    }
    el.innerHTML = items.join("") || "—";
  }

  async function renderHistory() {
    const tbody = document.getElementById("lockehead-history-body");
    if (!tbody) return;
    try {
      const [histRes, liveRes] = await Promise.all([
        fetch("/data/locke-head-history.json?_t=" + Date.now(), { cache: "no-store" }),
        fetch("/data/locke-head-alert.json?_t=" + Date.now(), { cache: "no-store" }).catch(function () { return null; })
      ]);
      if (!histRes.ok) throw new Error("HTTP " + histRes.status);
      const data = await histRes.json();
      const liveData = liveRes && liveRes.ok ? await liveRes.json() : null;
      renderForecastFuture(data, liveData);
      const events = (data.events || []).slice().reverse();
      tbody.innerHTML = events.map(function (ev) {
        const c = badgeColor(ev.level);
        const m = ev.models || {};
        const modelSummary = Object.keys(m).map(function (k) {
          const item = m[k];
          return `${esc(k)}: ${esc(item.vote)} (24h=${esc(item.h24)}mm, 72h=${esc(item.h72)}mm)`;
        }).join("<br>");
        return `
          <tr style="border-bottom:1px solid var(--border,#e2e8f0);">
            <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${esc(ev.generated_local)}<br><code style="font-size:0.74rem;color:var(--text-muted,#64748b);">${esc(ev.generated_utc)}</code></td>
            <td style="padding:10px;white-space:nowrap;font-size:0.84rem;"><strong>${esc(ev.target_local)}</strong></td>
            <td style="padding:10px;font-size:0.84rem;">
              <span style="display:inline-block;padding:3px 8px;border-radius:6px;background:${c.bg};border:1px solid ${c.border};color:${c.text};font-weight:700;">${esc(ev.level)}</span>
              <div style="font-size:0.78rem;margin-top:4px;color:var(--text-muted,#475569);">${esc(ev.transition)}</div>
            </td>
            <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${esc(ev.precip_1h_median_mm)} mm/h<br><small style="color:var(--text-muted,#64748b);">[${esc((ev.precip_1h_range_mm || []).join("–"))}]</small><br>${esc(ev.temp_air_c)} °C</td>
            <td style="padding:10px;font-size:0.78rem;line-height:1.45;">${modelSummary}</td>
            <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${ev.cehq_046502_m ? `<strong>${esc(ev.cehq_046502_m)} m</strong>` : "n/d"}${ev.cehq_delta_3h_m != null ? `<br><small>Δ3h: ${esc(ev.cehq_delta_3h_m)} m</small>` : ""}</td>
          </tr>
        `;
      }).join("");
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" style="padding:12px;">Erreur de chargement : ${esc(err.message)}</td></tr>`;
    }
  }

  async function sendLocalNotification(title, body) {
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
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
          "Veille Locke Head : " + key,
          (data.highest_alert && data.highest_alert.reason) || "Mise à jour de la veille hydro-météorologique."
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
      btn.textContent = enabled ? I18N.pushOn : I18N.pushOff;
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

  document.addEventListener("DOMContentLoaded", function () {
    initPushButton();
    renderLive();
    renderHistory();
  });
})();
