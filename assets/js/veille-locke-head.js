(function () {
  "use strict";

  const LANG = (document.documentElement.lang || "fr").toLowerCase().slice(0, 2);
  const PUSH_KEY = "wg_lockehead_push_enabled";
  const LAST_KEY = "wg_lockehead_last_seen_alert";
  let IS_EMBED = false;
  try {
    IS_EMBED = (window.self !== window.top) || new URLSearchParams(window.location.search).has("embed");
  } catch (_) {
    IS_EMBED = true;
  }

  function applyEmbedMode() {
    if (!IS_EMBED) return;
    document.documentElement.classList.add("wg-lockehead-embed");
    const hideTargets = document.querySelectorAll("[data-hide-on-embed=\"true\"], #navbar-placeholder");
    hideTargets.forEach(function (el) {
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

  const I18N = {
    fr: {
      levelLabels: {
        AUCUNE: "🟢 Normal — Rien de particulier",
        JAUNE: "🟡 À surveiller — Pluie ou dégel en vue",
        SURVEILLANCE_METEO: "🟡 À surveiller — Pluie ou dégel en vue",
        ROUGE: "🔴 Alerte élevée — Risque fort de ruissellement",
        SURVEILLANCE_RENFORCEE: "🔴 Alerte élevée — Risque fort de ruissellement"
      },
      transitionLabels: {
        NOUVELLE_ALERTE: "Nouvelle alerte",
        MAINTIEN: "Maintien",
        HAUSSE_ROUGE: "Passage au rouge",
        MAINTIEN_ROUGE: "Maintien au rouge",
        BAISSE_ROUGE_VERS_JAUNE: "Baisse (rouge → jaune)"
      },
      updated: "Mis à jour",
      currentHour: "En ce moment",
      nextPeak: "Prochain moment à surveiller",
      precip1h: "Pluie",
      precip24h: "Pluie accumulée (24 h / 3 jours)",
      temp: "Température",
      cehq: "Niveau de la Rivière aux Chiens (CEHQ)",
      nonePeak: "Rien à signaler dans les prochaines 24 h",
      consensusFmt: function (r, y, tot) {
        if (r >= 2) return `${r} modèles météo sur ${tot} en alerte rouge`;
        if (y + r >= 2) return `${y + r} modèles météo sur ${tot} à surveiller`;
        return `Situation calme (${tot} modèles vérifiés)`;
      },
      detailsTech: "Voir les détails techniques",
      pushOn: "✅ Notifications Push Locke Head activées (canal séparé)",
      pushOff: "🔔 Activer les notifications Push Locke Head (séparées)",
      pushDenied: "Notifications bloquées par votre navigateur (autorisez-les dans les réglages).",
      pushUnsupported: "Votre navigateur ne supporte pas les notifications Web Push.",
      pushTestTitle: "Veille Locke Head — Canal séparé activé",
      pushTestBody: "Vous recevrez uniquement les alertes hydro-météorologiques Locke Head lors d'une mise à jour."
    },
    en: {
      levelLabels: {
        AUCUNE: "🟢 Normal — Nothing unusual",
        JAUNE: "🟡 Watch — Rain or thaw ahead",
        SURVEILLANCE_METEO: "🟡 Watch — Rain or thaw ahead",
        ROUGE: "🔴 High Watch — Strong runoff conditions",
        SURVEILLANCE_RENFORCEE: "🔴 High Watch — Strong runoff conditions"
      },
      transitionLabels: {
        NOUVELLE_ALERTE: "New alert",
        MAINTIEN: "Maintained",
        HAUSSE_ROUGE: "Upgraded to Red",
        MAINTIEN_ROUGE: "Red maintained",
        BAISSE_ROUGE_VERS_JAUNE: "Lowered (Red → Yellow)"
      },
      updated: "Updated",
      currentHour: "Right now",
      nextPeak: "Next window to watch",
      precip1h: "1h rain",
      precip24h: "Total rain (24h / 3 days)",
      temp: "Temperature",
      cehq: "Rivière aux Chiens level (CEHQ)",
      nonePeak: "Nothing unusual in the next 24h",
      consensusFmt: function (r, y, tot) {
        if (r >= 2) return `${r} out of ${tot} weather models on Red alert`;
        if (y + r >= 2) return `${y + r} out of ${tot} weather models on Watch`;
        return `Calm conditions (${tot} models checked)`;
      },
      detailsTech: "Technical details",
      pushOn: "✅ Locke Head Push notifications enabled (separate channel)",
      pushOff: "🔔 Enable Locke Head Push notifications (separate)",
      pushDenied: "Notifications are blocked by your browser settings.",
      pushUnsupported: "Your browser does not support Web Push notifications.",
      pushTestTitle: "Locke Head Watch — Separate channel enabled",
      pushTestBody: "You will only receive Locke Head hydro-meteorological watch alerts on updates."
    },
    es: {
      levelLabels: {
        AUCUNE: "🟢 Normal — Sin novedad",
        JAUNE: "🟡 En vigilancia — Lluvia o deshielo previsto",
        SURVEILLANCE_METEO: "🟡 En vigilancia — Lluvia o deshielo previsto",
        ROUGE: "🔴 Alerta alta — Fuerte riesgo de escorrentía",
        SURVEILLANCE_RENFORCEE: "🔴 Alerta alta — Fuerte riesgo de escorrentía"
      },
      transitionLabels: {
        NOUVELLE_ALERTE: "Nueva alerta",
        MAINTIEN: "Se mantiene",
        HAUSSE_ROUGE: "Subida a rojo",
        MAINTIEN_ROUGE: "Rojo mantenido",
        BAISSE_ROUGE_VERS_JAUNE: "Bajada (rojo → amarillo)"
      },
      updated: "Actualizado",
      currentHour: "Ahora mismo",
      nextPeak: "Próximo momento a vigilar",
      precip1h: "Lluvia 1 h",
      precip24h: "Lluvia acumulada (24 h / 3 días)",
      temp: "Temperatura",
      cehq: "Nivel Rivière aux Chiens (CEHQ)",
      nonePeak: "Nada particular en las próximas 24 h",
      consensusFmt: function (r, y, tot) {
        if (r >= 2) return `${r} de ${tot} modelos en alerta roja`;
        if (y + r >= 2) return `${y + r} de ${tot} modelos en vigilancia`;
        return `Situación tranquila (${tot} modelos revisados)`;
      },
      detailsTech: "Detalles técnicos",
      pushOn: "✅ Notificaciones Push Locke Head activadas (canal separado)",
      pushOff: "🔔 Activar notificaciones Push Locke Head (separadas)",
      pushDenied: "Notificaciones bloqueadas por el navegador.",
      pushUnsupported: "Su navegador no admite notificaciones Web Push.",
      pushTestTitle: "Vigilancia Locke Head — Canal separado activado",
      pushTestBody: "Solo recibirá alertas hidrometeorológicas de Locke Head cuando haya cambios."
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
      const lvlName = (I18N.levelLabels && I18N.levelLabels[latest.level]) || latest.level;
      const m = latest.models || {};
      const keys = Object.keys(m);
      const redCount = keys.filter(function (k) { return String(m[k].vote || "").includes("ROUGE"); }).length;
      const yellowCount = keys.filter(function (k) { return String(m[k].vote || "").includes("JAUNE"); }).length;
      const plainSummary = I18N.consensusFmt ? I18N.consensusFmt(redCount, yellowCount, keys.length) : "";
      const mLine = keys.map(function (k) {
        return `${esc(k)}: ${esc(m[k].vote)} (48h=${esc(m[k].h48 ?? "—")}mm, 72h=${esc(m[k].h72 ?? "—")}mm)`;
      }).join(" · ");
      items.push(`
        <div style="border:1px solid ${c.border};border-left:5px solid ${c.border};background:${c.bg};border-radius:10px;padding:14px 16px;">
          <div style="font-weight:700;color:${c.text};margin-bottom:6px;">${esc(targetLabel)} : ${esc(latest.target_local)} — ${esc(lvlName)}</div>
          <div style="font-size:0.9rem;line-height:1.55;margin-bottom:6px;"><strong>${esc(plainSummary)}</strong>${latest.cehq_046502_m ? ` · ${esc(cehqLabel)} : <strong>${esc(latest.cehq_046502_m)} m</strong>` : ""}</div>
          <details style="font-size:0.8rem;color:var(--text-muted,#475569);margin-top:4px;">
            <summary style="cursor:pointer;font-weight:600;">${esc(I18N.detailsTech)}</summary>
            <div style="margin-top:6px;">${esc(latest.summary)}<br>${mLine}</div>
          </details>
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

  let ALL_EVENTS = [];
  let ACTIVE_FILTER = "all";

  function renderReliability(data) {
    const box = document.getElementById("lockehead-reliability-box");
    if (!box) return;
    const events = (data && data.events) || [];
    const reds = events.filter(function (e) { return e.color === "red"; }).length;
    const yellows = events.filter(function (e) { return e.color === "yellow"; }).length;

    const labels = LANG === "en" ? {
      title: "Observed Field Reliability Rate (Calibration in Progress)",
      rate: "100% (1 / 1 verified episode)",
      note: "14–15 Dec. 2026 episode: Red alert issued 48h ahead → +58.4 cm CEHQ 046502 rise and spill observed Dec. 15 (exploratory sample, 0 false positives documented so far).",
      counts: `${reds} Red bulletins · ${yellows} Yellow bulletins archived`,
      fAll: `All (${events.length})`,
      fRed: `🔴 Red only (${reds})`,
      fYellow: `🟡 Yellow only (${yellows})`
    } : LANG === "es" ? {
      title: "Tasa de fiabilidad observada en terreno (calibración en curso)",
      rate: "100 % (1 / 1 episodio verificado)",
      note: "Episodio del 14–15 dic. 2026: alerta roja emitida 48 h antes → subida CEHQ +58,4 cm y derrame constatado el 15 dic. (muestra exploratoria, 0 falsos positivos documentados hasta hoy).",
      counts: `${reds} boletines Rojos · ${yellows} boletines Amarillos archivados`,
      fAll: `Todos (${events.length})`,
      fRed: `🔴 Solo Rojo (${reds})`,
      fYellow: `🟡 Solo Amarillo (${yellows})`
    } : {
      title: "Taux de fiabilité observé sur le terrain (calibrage en cours)",
      rate: "100 % (1 / 1 épisode suivi vérifié)",
      note: "Épisode du 14–15 déc. 2026 : alerte rouge émise 48 h avant → hausse CEHQ +58,4 cm et déversement constaté le 15 déc. (échantillon exploratoire, 0 faux positif documenté à ce jour).",
      counts: `${reds} bulletins Rouge · ${yellows} bulletins Jaune archivés`,
      fAll: `Toutes (${events.length})`,
      fRed: `🔴 Rouge seulement (${reds})`,
      fYellow: `🟡 Jaune seulement (${yellows})`
    };

    box.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;border:1px solid var(--border,#e2e8f0);border-left:5px solid #10b981;border-radius:10px;background:rgba(16,185,129,0.07);margin-bottom:12px;">
        <div>
          <div style="font-size:0.82rem;color:var(--text-muted,#475569);font-weight:700;">${esc(labels.title)}</div>
          <div style="font-size:1.15rem;font-weight:800;color:#047857;margin:2px 0;">${esc(labels.rate)}</div>
          <div style="font-size:0.83rem;color:var(--text-muted,#475569);line-height:1.5;">${esc(labels.note)}</div>
          <div style="font-size:0.82rem;font-weight:600;margin-top:4px;">${esc(labels.counts)}</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="btn btn-outline-sm" data-lh-filter="all">${esc(labels.fAll)}</button>
          <button type="button" class="btn btn-outline-sm" data-lh-filter="red">${esc(labels.fRed)}</button>
          <button type="button" class="btn btn-outline-sm" data-lh-filter="yellow">${esc(labels.fYellow)}</button>
        </div>
      </div>
    `;

    box.querySelectorAll("[data-lh-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ACTIVE_FILTER = btn.getAttribute("data-lh-filter") || "all";
        renderHistoryRows();
      });
    });
  }

  function renderHistoryRows() {
    const tbody = document.getElementById("lockehead-history-body");
    if (!tbody) return;
    const events = ALL_EVENTS.filter(function (ev) {
      if (ACTIVE_FILTER === "red") return ev.color === "red";
      if (ACTIVE_FILTER === "yellow") return ev.color === "yellow";
      return true;
    }).slice().reverse();

    tbody.innerHTML = events.map(function (ev) {
      const c = badgeColor(ev.level);
      const lvlName = (I18N.levelLabels && I18N.levelLabels[ev.level]) || ev.level;
      const transName = (I18N.transitionLabels && I18N.transitionLabels[ev.transition]) || ev.transition;
      const m = ev.models || {};
      const keys = Object.keys(m);
      const redCount = keys.filter(function (k) { return String(m[k].vote || "").includes("ROUGE"); }).length;
      const yellowCount = keys.filter(function (k) { return String(m[k].vote || "").includes("JAUNE"); }).length;
      const plainConsensus = I18N.consensusFmt ? I18N.consensusFmt(redCount, yellowCount, keys.length) : "";
      const modelSummary = keys.map(function (k) {
        const item = m[k];
        return `${esc(k)}: ${esc(item.vote)} (24h=${esc(item.h24)}mm, 72h=${esc(item.h72)}mm)`;
      }).join("<br>");
      return `
        <tr style="border-bottom:1px solid var(--border,#e2e8f0);">
          <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${esc(ev.generated_local)}</td>
          <td style="padding:10px;white-space:nowrap;font-size:0.84rem;"><strong>${esc(ev.target_local)}</strong></td>
          <td style="padding:10px;font-size:0.84rem;">
            <span style="display:inline-block;padding:3px 8px;border-radius:6px;background:${c.bg};border:1px solid ${c.border};color:${c.text};font-weight:700;">${esc(lvlName)}</span>
            <div style="font-size:0.78rem;margin-top:4px;color:var(--text-muted,#475569);">${esc(transName)}</div>
          </td>
          <td style="padding:10px;white-space:nowrap;font-size:0.84rem;">${esc(ev.precip_1h_median_mm)} mm/h<br><small style="color:var(--text-muted,#64748b);">${esc(ev.temp_air_c)} °C</small></td>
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
      ALL_EVENTS = data.events || [];
      renderForecastFuture(data, liveData);
      renderReliability(data);
      renderHistoryRows();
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
    applyEmbedMode();
    const copyEmbedBtn = document.getElementById("btn-copy-embed");
    if (copyEmbedBtn) {
      copyEmbedBtn.addEventListener("click", async function () {
        const code = `<iframe src="https://williamguindon.me/${LANG === "en" ? "en/" : LANG === "es" ? "es/" : ""}veille-locke-head?embed=1" title="Veille Locke Head — William Guindon" width="100%" height="420" style="border:0;border-radius:12px;" loading="lazy"></iframe>`;
        try {
          await navigator.clipboard.writeText(code);
          copyEmbedBtn.textContent = LANG === "en" ? "✅ Iframe code copied!" : LANG === "es" ? "✅ ¡Código iframe copiado!" : "✅ Code iframe copié !";
        } catch (_) {
          window.prompt("Code iframe :", code);
        }
      });
    }
    initPushButton();
    renderLive();
    renderHistory();
  });
})();
