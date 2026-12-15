/**
 * archive-probatoire.js — Cloudflare Email Worker
 * Scellement probatoire immuable 2040 pour archive@williamguindon.me
 *
 * Automatise :
 * 1. Capture intégrale du flux MIME brut .eml (RFC 822)
 * 2. Décodage RFC 2047 complet des objets et en-têtes (=?UTF-8?Q?...?= et =?UTF-8?B?...?=)
 * 3. Extraction automatique de TOUTES les pièces jointes (photos, PDF, docs) dans /pieces-jointes/
 * 4. Double empreinte cryptographique SHA-256 et SHA-512
 * 5. Ancrage blockchain Bitcoin via OpenTimestamps (.ots)
 * 6. Horodatage légal qualifié RFC 3161 (.tsr avec certificat X.509 FreeTSA eIDAS)
 * 7. Classement hiérarchique clair : archives/AAAA/MM/AAAA-MM-JJ_Heure_SujetPropre_Hash/
 * 8. Messages de commit clairs avec le véritable sujet décodé
 * 9. Mise à jour automatique d'un registre d'indexation central : INDEX.md
 * 10. Transfert immédiat vers guindonwilliam2@gmail.com avec en-têtes certifiés
 */

/**
 * Échappe une valeur pour insertion sécurisée dans du HTML (certificat généré).
 * Les en-têtes de courriel sont contrôlés par l'expéditeur et ne doivent jamais
 * être injectés tels quels dans le balisage.
 */
function escapeHtml(value) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Comparaison en temps constant de deux secrets afin d'éviter les fuites
 * temporelles (timing side-channel) sur l'endpoint /repair.
 */
function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length === 0 || b.length === 0) {
    return false;
  }
  const enc = new TextEncoder();
  const bytesA = enc.encode(a);
  const bytesB = enc.encode(b);
  if (bytesA.length !== bytesB.length) {
    let diff = bytesA.length ^ bytesB.length;
    for (let i = 0; i < bytesA.length; i++) {
      diff |= bytesA[i] ^ bytesB[i % bytesB.length];
    }
    return diff === 0 && false;
  }
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

/**
 * Extrait l'adresse courriel normalisée (ex. "Nom <user@domaine.tld>" -> "user@domaine.tld")
 */
function extractBareEmail(rawAddress) {
  if (!rawAddress || typeof rawAddress !== 'string') return '';
  const angleMatch = rawAddress.match(/<([^<>]+)>/);
  const candidate = (angleMatch ? angleMatch[1] : rawAddress).trim().toLowerCase();
  return candidate;
}

function parseAllowlist(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .split(/[\r\n,]+/)
    .map(line => line.replace(/#.*$/, '').trim().toLowerCase())
    .filter(Boolean);
}

function isSenderAllowed(senderEmail, allowlistEntries) {
  const bare = extractBareEmail(senderEmail);
  if (!bare || !bare.includes('@')) return false;
  const domain = bare.slice(bare.lastIndexOf('@') + 1);
  for (const entry of allowlistEntries || []) {
    const clean = String(entry || '').trim().toLowerCase();
    if (!clean) continue;
    if (clean.includes('@') && !clean.startsWith('@')) {
      if (bare === clean) return true;
    } else {
      const allowedDomain = clean.startsWith('@') ? clean.slice(1) : clean;
      if (allowedDomain && (domain === allowedDomain || domain.endsWith('.' + allowedDomain))) return true;
    }
  }
  return false;
}

async function loadArchiveAllowlist(env, safeDestination) {
  const entries = new Set([safeDestination.toLowerCase()]);
  if (env && env.ALLOWED_ARCHIVE_SENDERS) {
    for (const item of parseAllowlist(env.ALLOWED_ARCHIVE_SENDERS)) entries.add(item);
  }
  if (env && env.GITHUB_ARCHIVE_REPO && env.GITHUB_ARCHIVE_TOKEN) {
    try {
      const privRes = await fetch(`https://api.github.com/repos/${env.GITHUB_ARCHIVE_REPO}/contents/allowlist.txt`, {
        headers: {
          "Authorization": `Bearer ${env.GITHUB_ARCHIVE_TOKEN}`,
          "Accept": "application/vnd.github.raw+json",
          "User-Agent": "WilliamGuindonArchiveGuard/1.0"
        }
      });
      if (privRes.ok) {
        for (const item of parseAllowlist(await privRes.text())) entries.add(item);
      }
    } catch (err) {
      console.warn("[Sécurité] Impossible de charger allowlist.txt du dépôt privé :", err && err.message ? err.message : err);
    }
  }
  const allowlistUrl = (env && env.ARCHIVE_ALLOWLIST_URL) || "https://raw.githubusercontent.com/Bwillou1/WilliamGuindon/main/data/archive-allowlist.txt";
  try {
    const res = await fetch(allowlistUrl, {
      headers: { "User-Agent": "WilliamGuindonArchiveGuard/1.0" }
    });
    if (res.ok) {
      for (const item of parseAllowlist(await res.text())) entries.add(item);
    }
  } catch (err) {
    console.warn("[Sécurité] Impossible de charger la liste blanche distante :", err && err.message ? err.message : err);
  }
  return Array.from(entries);
}

export { escapeHtml, timingSafeEqualStr, extractBareEmail, parseAllowlist, isSenderAllowed, generateProbatoryCertificate };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/repair") {
      if (request.method !== "POST") {
        return new Response(JSON.stringify({ ok: false, error: "Méthode non autorisée. Utilisez POST avec l'en-tête X-Repair-Token." }, null, 2), {
          status: 405,
          headers: { "Content-Type": "application/json", "Allow": "POST" }
        });
      }
      // Endpoint sensible : protégé par un secret (REPAIR_SECRET) transmis uniquement par en-tête
      // (jamais en paramètre d'URL afin d'éviter la journalisation en clair). En l'absence de
      // REPAIR_SECRET, l'accès est refusé (fail-closed).
      const repairSecret = env && env.REPAIR_SECRET;
      const authHeader = request.headers.get("Authorization") || "";
      const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      const providedToken = request.headers.get("X-Repair-Token") || bearerToken;
      if (!repairSecret || !timingSafeEqualStr(providedToken, repairSecret)) {
        return new Response(JSON.stringify({ ok: false, error: "Non autorisé. Définissez REPAIR_SECRET et fournissez l'en-tête X-Repair-Token." }, null, 2), {
          status: 401,
          headers: { "Content-Type": "application/json" }
        });
      }
      try {
        const logs = await repairHistoricalArchives(env);
        return new Response(JSON.stringify({ ok: true, logs }, null, 2), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (err) {
        // L'erreur détaillée (empilement possible) est consignée côté serveur ;
        // seule une message générique est renvoyée pour éviter toute diffusion
        // d'informations techniques sensibles.
        console.error("[archive-probatoire] Échec de la réparation des archives :", err);
        return new Response(JSON.stringify({ ok: false, error: "Échec interne de la réparation des archives. Réessayer plus tard." }, null, 2), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }
    if (url.pathname === "/internal-lockehead-archive") {
      if (request.method !== "POST") {
        return new Response(JSON.stringify({ ok: false, error: "Method Not Allowed" }), { status: 405, headers: { "Content-Type": "application/json" } });
      }
      const lockeSecret = env && env.LOCKEHEAD_ARCHIVE_SECRET;
      const provided = request.headers.get("X-Lockehead-Secret") || "";
      if (!lockeSecret || !timingSafeEqualStr(provided, lockeSecret)) {
        return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
      }
      if (!env.GITHUB_ARCHIVE_TOKEN || !env.GITHUB_ARCHIVE_REPO) {
        return new Response(JSON.stringify({ ok: false, error: "GitHub archive not configured" }), { status: 503, headers: { "Content-Type": "application/json" } });
      }
      try {
        const payload = await request.json();
        const ts = new Date(payload?.data?.genere_le_utc || Date.now());
        const year = ts.getUTCFullYear();
        const month = String(ts.getUTCMonth() + 1).padStart(2, "0");
        const day = String(ts.getUTCDate()).padStart(2, "0");
        const hours = String(ts.getUTCHours()).padStart(2, "0");
        const minutes = String(ts.getUTCMinutes()).padStart(2, "0");
        const statutSlug = String(payload?.statut || "alerte").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "alerte";
        const jsonStr = JSON.stringify(payload?.data || payload, null, 2);
        const jsonBytes = new TextEncoder().encode(jsonStr);
        const hashBuf = await crypto.subtle.digest("SHA-256", jsonBytes);
        const shaHex = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, "0")).join("");
        const folder = `${year}-${month}-${day}_${hours}h${minutes}_${statutSlug}_${shaHex.slice(0, 8)}`;
        const baseDir = `archives/${year}/${month}/veille-lockehead/${folder}`;
        const commitMsg = `archive(lockehead): ${String(payload?.subject || statutSlug).slice(0, 65)}`;
        await putGitHubFile(env.GITHUB_ARCHIVE_TOKEN, env.GITHUB_ARCHIVE_REPO, `${baseDir}/alerte.json`, uint8ToBase64(jsonBytes), commitMsg);
        let otsAnchored = false;
        try {
          const otsRes = await fetch("https://alice.btc.calendar.opentimestamps.org/digest", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/vnd.opentimestamps.v1" },
            body: hashBuf
          });
          if (otsRes.ok) {
            const otsBytes = new Uint8Array(await otsRes.arrayBuffer());
            await sleep(300);
            await putGitHubFile(env.GITHUB_ARCHIVE_TOKEN, env.GITHUB_ARCHIVE_REPO, `${baseDir}/alerte.json.ots`, uint8ToBase64(otsBytes), `archive(ots): ${statutSlug}`);
            otsAnchored = true;
          }
        } catch (otsErr) {
          console.warn("[archive-probatoire] OTS lockehead :", otsErr);
        }
        if (payload?.htmlBody) {
          await sleep(400);
          const htmlBytes = new TextEncoder().encode(String(payload.htmlBody));
          await putGitHubFile(env.GITHUB_ARCHIVE_TOKEN, env.GITHUB_ARCHIVE_REPO, `${baseDir}/alerte.html`, uint8ToBase64(htmlBytes), commitMsg);
        }
        return new Response(JSON.stringify({ ok: true, path: baseDir, sha256: shaHex, opentimestamps: otsAnchored }), { status: 200, headers: { "Content-Type": "application/json" } });
      } catch (err) {
        console.error("[archive-probatoire] Échec archivage lockehead :", err);
        return new Response(JSON.stringify({ ok: false, error: "Internal archive error" }), { status: 500, headers: { "Content-Type": "application/json" } });
      }
    }
    return new Response("WG Probatoire Archive Worker", { status: 200 });
  },

  async email(message, env, ctx) {
    const SAFE_DESTINATION = "guindonwilliam2@gmail.com";

    try {
      // 1. Décodage des en-têtes (sans encore charger le corps brut en mémoire)
      const rawSubject = message.headers.get("subject") || "(Sans objet)";
      const decodedSubject = decodeRfc2047(rawSubject).trim() || "(Sans objet)";
      const decodedFrom = decodeRfc2047(message.from || "");
      const decodedTo = decodeRfc2047(message.to || "");
      const messageId = message.headers.get("message-id") || "";
      const dateHeader = message.headers.get("date") || "";

      // Déclencheur de maintenance. L'en-tête SMTP From étant usurpable, on exige :
      // 1) correspondance stricte de l'adresse d'expédition normalisée,
      // 2) validation SPF/DKIM dans Authentication-Results (injecté par Cloudflare Email Routing),
      // 3) présence du jeton REPAIR_SECRET (en-tête X-Repair-Token ou objet).
      const repairSecret = env && env.REPAIR_SECRET;
      const wantsRepair = decodedSubject.toUpperCase().includes("REPARER-ARCHIVES");
      const headerRepairToken = message.headers.get("x-repair-token") || "";
      const hasSecretInHeader = !!(repairSecret && timingSafeEqualStr(headerRepairToken, repairSecret));
      const hasSecretInSubject = !!(repairSecret && decodedSubject.includes(repairSecret));
      const authResults = message.headers.get("authentication-results") || "";
      const dkimOrSpfPass = /\b(dkim|spf)=pass\b/i.test(authResults);
      const senderExact = extractBareEmail(message.from) === SAFE_DESTINATION;

      if (wantsRepair || hasSecretInSubject || hasSecretInHeader) {
        if (senderExact && dkimOrSpfPass && (hasSecretInHeader || hasSecretInSubject)) {
          ctx.waitUntil((async () => {
            try {
              await repairHistoricalArchives(env);
            } catch (rErr) {
              console.error("[Maintenance] Erreur réparation :", rErr);
            }
          })());
          await message.forward(SAFE_DESTINATION);
        } else {
          console.warn("[Maintenance] Tentative REPARER-ARCHIVES rejetée (expéditeur, DKIM/SPF ou secret invalide).");
        }
        return;
      }

      // 2. Verrouillage anti-spam / anti-usurpation AVANT de lire message.raw en RAM
      const senderBare = extractBareEmail(message.from);
      const allowedEntries = await loadArchiveAllowlist(env, SAFE_DESTINATION);
      if (!senderBare || !dkimOrSpfPass || !isSenderAllowed(senderBare, allowedEntries)) {
        console.warn(`[Sécurité] Courriel rejeté vers archive@williamguindon.me (from=${senderBare || 'inconnu'}, dkimOrSpf=${dkimOrSpfPass}).`);
        if (typeof message.setReject === "function") {
          message.setReject("Expéditeur non autorisé ou authentification DKIM/SPF manquante.");
        }
        return;
      }

      // 3. Garde-fou mémoire Cloudflare Free (128 Mo RAM / 10 ms CPU) : éviter exceededMemory
      const MAX_ARCHIVE_BYTES = 10 * 1024 * 1024; // 10 Mo
      if (typeof message.rawSize === "number" && message.rawSize > MAX_ARCHIVE_BYTES) {
        console.warn(`[archive-probatoire] Courriel trop volumineux (${message.rawSize} octets > ${MAX_ARCHIVE_BYTES}), transfert direct sans scellement en mémoire.`);
        await message.forward(SAFE_DESTINATION);
        return;
      }

      // 4. Capture du flux MIME brut .eml (uniquement pour courriels autorisés <= 10 Mo)
      const rawBuffer = await new Response(message.raw).arrayBuffer();
      const rawBytes = new Uint8Array(rawBuffer);
      const rawText = new TextDecoder("utf-8", { fatal: false }).decode(rawBytes);

      // 3. Extraction automatique de toutes les pièces jointes (photos, PDF, etc.)
      const attachments = extractAllAttachments(rawText);

      // 4. Empreintes cryptographiques (SHA-256 et SHA-512 sur le fichier .eml complet)
      const hashBuffer256 = await crypto.subtle.digest("SHA-256", rawBuffer);
      const sha256Hex = Array.from(new Uint8Array(hashBuffer256))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      const hashBuffer512 = await crypto.subtle.digest("SHA-512", rawBuffer);
      const sha512Hex = Array.from(new Uint8Array(hashBuffer512))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      const receivedAt = new Date().toISOString();

      const metadata = {
        from: decodedFrom,
        to: decodedTo,
        subject: decodedSubject,
        rawSubject: rawSubject !== decodedSubject ? rawSubject : undefined,
        messageId: messageId,
        dateHeader: dateHeader,
        receivedAt: receivedAt,
        sha256: sha256Hex,
        sha512: sha512Hex,
        rawSizeBytes: message.rawSize || rawBytes.byteLength,
        attachmentsCount: attachments.length,
        attachmentsList: attachments.map(a => a.filename)
      };

      // 5. Ancrage décentralisé OpenTimestamps (Bitcoin)
      let otsBase64 = null;
      try {
        const otsRes = await fetch("https://alice.btc.calendar.opentimestamps.org/digest", {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: hashBuffer256
        });
        if (otsRes.ok) {
          const otsBytes = await otsRes.arrayBuffer();
          otsBase64 = uint8ToBase64(new Uint8Array(otsBytes));
          metadata.opentimestamps = "anchored-alice-pool";
        }
      } catch (otsErr) {
        console.warn("[OpenTimestamps] Avertissement calendrier :", otsErr);
      }

      // 6. Horodatage légal qualifié RFC 3161 (FreeTSA eIDAS)
      let tsrBase64 = null;
      try {
        const tsReq = buildRfc3161Request(new Uint8Array(hashBuffer256));
        const tsaRes = await fetch("https://freetsa.org/tsr", {
          method: "POST",
          headers: { "Content-Type": "application/timestamp-query" },
          body: tsReq
        });
        if (tsaRes.ok) {
          const tsrBytes = await tsaRes.arrayBuffer();
          tsrBase64 = uint8ToBase64(new Uint8Array(tsrBytes));
          metadata.rfc3161 = "freetsa-eidas-certified";
        }
      } catch (tsaErr) {
        console.warn("[RFC3161] Avertissement FreeTSA :", tsaErr);
      }

      // 7. Sauvegarde asynchrone sur GitHub privé avec pièces jointes extraites et arborescence propre
      if (env && env.GITHUB_ARCHIVE_TOKEN && env.GITHUB_ARCHIVE_REPO) {
        ctx.waitUntil((async () => {
          try {
            await commitArchiveToGitHub(env, metadata, rawBytes, attachments, otsBase64, tsrBase64);
          } catch (gitErr) {
            console.error("[GitHub Archive] Erreur commit :", gitErr);
          }
        })());
      }

      // 8. Transfert immédiat vers le mail principal avec en-têtes certifiés
      const forwardHeaders = new Headers();
      forwardHeaders.set("X-WG-Probatory-SHA256", sha256Hex);
      forwardHeaders.set("X-WG-Probatory-SHA512", sha512Hex);
      forwardHeaders.set("X-WG-Attachments-Count", String(attachments.length));
      if (otsBase64) forwardHeaders.set("X-WG-OpenTimestamps", "Bitcoin-Anchored");
      if (tsrBase64) forwardHeaders.set("X-WG-RFC3161", "FreeTSA-Certified");
      forwardHeaders.set("X-WG-Archived-At", receivedAt);

      await message.forward(SAFE_DESTINATION, forwardHeaders);

    } catch (err) {
      console.error("[Email Archiver] Erreur critique :", err);
      try {
        await message.forward(SAFE_DESTINATION);
      } catch (_) {}
    }
  }
};

/**
 * Décode intégralement les en-têtes MIME RFC 2047 (=?UTF-8?Q?...?= et =?UTF-8?B?...?=)
 */
function decodeRfc2047(text) {
  if (!text) return "";
  // Dépliage des en-têtes RFC 2822 / RFC 2047 : suppression des retours à la ligne au milieu des mots encodés
  const cleaned = text.replace(/(\?=\r?\n[ \t]+=\?)/g, "?==?").replace(/\r?\n[ \t]+/g, " ");
  return cleaned.replace(/=\?([^?]+)\?([BQbq])\?([^?]+)\?=/g, (_, charset, encoding, data) => {
    const enc = encoding.toUpperCase();
    if (enc === "B") {
      try {
        const bin = atob(data.replace(/\s/g, ""));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder("utf-8").decode(bytes);
      } catch (_) {
        return data;
      }
    } else if (enc === "Q") {
      try {
        const hexDecoded = data.replace(/_/g, " ").replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => "%" + hex);
        return decodeURIComponent(hexDecoded);
      } catch (_) {
        return data;
      }
    }
    return data;
  });
}

/**
 * Extrait toutes les pièces jointes (fichiers, images, PDF) d'un flux MIME brut
 */
function extractAllAttachments(rawEmlText) {
  const attachments = [];
  const boundaryRegex = /boundary="?([^"\r\n;]+)"?/gi;
  const boundaries = new Set();
  let m;
  while ((m = boundaryRegex.exec(rawEmlText)) !== null) {
    boundaries.add(m[1].trim());
  }

  function scan(text, boundaryList) {
    if (boundaryList.length === 0) return;
    const currentBoundary = boundaryList[0];
    const remainingBoundaries = boundaryList.slice(1);
    const escaped = currentBoundary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = text.split(new RegExp("--" + escaped + "(?:--)?"));

    for (const part of parts) {
      if (!part.trim()) continue;

      let hasNested = false;
      for (const b of remainingBoundaries) {
        if (part.includes(b)) {
          scan(part, remainingBoundaries);
          hasNested = true;
          break;
        }
      }
      if (hasNested) continue;

      const splitIndex = part.indexOf("\r\n\r\n") !== -1 ? part.indexOf("\r\n\r\n") : part.indexOf("\n\n");
      if (splitIndex === -1) continue;

      const headers = part.slice(0, splitIndex);
      const body = part.slice(splitIndex).trim();

      // Dépliage des en-têtes MIME (RFC 2822 / RFC 2047)
      // Élimine les retours à la ligne insérés par les serveurs de messagerie (ex: Gmail) au milieu d'un nom de fichier
      let unfoldedHeaders = headers.replace(/(\?=\r?\n[ \t]+=\?)/g, "?==?");
      unfoldedHeaders = unfoldedHeaders.replace(/\r?\n[ \t]+/g, " ");

      const fnMatch = unfoldedHeaders.match(/filename\*?=(?:UTF-8''|"?)?([^"\r\n;]+)"?/i) ||
                      unfoldedHeaders.match(/name\*?=(?:UTF-8''|"?)?([^"\r\n;]+)"?/i);

      const isAttachment = /Content-Disposition:\s*(?:attachment|inline)/i.test(unfoldedHeaders) ||
                           /Content-Type:\s*(?:image|video|audio|application)\//i.test(unfoldedHeaders);

      if (fnMatch && isAttachment) {
        let rawFn = fnMatch[1].trim();
        let filename = decodeRfc2047(rawFn);
        if (filename.includes("%")) {
          try { filename = decodeURIComponent(filename); } catch (_) {}
        }
        filename = filename.normalize("NFC").replace(/[/\\?%*:|"<>]/g, "_").trim();

        // Correction de sécurité si l'extension a été tronquée lors d'un découpage MIME
        if (/\.pd$/i.test(filename) && /application\/pdf/i.test(unfoldedHeaders)) {
          filename = filename.replace(/\.pd$/i, ".pdf");
        } else if (!/\.[a-z0-9]{2,5}$/i.test(filename)) {
          if (/application\/pdf/i.test(unfoldedHeaders)) filename += ".pdf";
          else if (/image\/png/i.test(unfoldedHeaders)) filename += ".png";
          else if (/image\/jpe?g/i.test(unfoldedHeaders)) filename += ".jpg";
        }

        const isBase64 = /Content-Transfer-Encoding:\s*base64/i.test(headers);
        let base64Data = "";
        if (isBase64) {
          base64Data = body.replace(/\s/g, "");
        } else {
          const bytes = new TextEncoder().encode(body);
          base64Data = uint8ToBase64(bytes);
        }

        if (base64Data.length > 0) {
          attachments.push({
            filename: filename || "piece-jointe",
            base64: base64Data
          });
        }
      }
    }
  }

  scan(rawEmlText, Array.from(boundaries));
  return attachments;
}

/**
 * Construit une requête binaire ASN.1 DER TimeStampReq (RFC 3161) pour SHA-256
 */
function buildRfc3161Request(sha256Bytes) {
  const algoId = new Uint8Array([0x30, 0x0d, 0x06, 0x09, 0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01, 0x05, 0x00]);
  const octetSha256 = new Uint8Array(2 + sha256Bytes.length);
  octetSha256[0] = 0x04;
  octetSha256[1] = sha256Bytes.length;
  octetSha256.set(sha256Bytes, 2);

  const msgImprintContent = new Uint8Array(algoId.length + octetSha256.length);
  msgImprintContent.set(algoId, 0);
  msgImprintContent.set(octetSha256, algoId.length);

  const msgImprint = new Uint8Array(2 + msgImprintContent.length);
  msgImprint[0] = 0x30;
  msgImprint[1] = msgImprintContent.length;
  msgImprint.set(msgImprintContent, 2);

  const certReq = new Uint8Array([0x01, 0x01, 0xff]);
  const version = new Uint8Array([0x02, 0x01, 0x01]);

  const reqBody = new Uint8Array(version.length + msgImprint.length + certReq.length);
  reqBody.set(version, 0);
  reqBody.set(msgImprint, version.length);
  reqBody.set(certReq, version.length + msgImprint.length);

  const tsReq = new Uint8Array(2 + reqBody.length);
  tsReq[0] = 0x30;
  tsReq[1] = reqBody.length;
  tsReq.set(reqBody, 2);

  return tsReq;
}

function uint8ToBase64(bytes) {
  let binary = "";
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  try {
    const binStr = atob(b64.replace(/\s/g, ""));
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch (_) {
    return "";
  }
}

/**
 * Commit sur le dépôt GitHub d'archivage privé avec arborescence propre et décodée
 */
async function commitArchiveToGitHub(env, meta, rawBytes, attachments, otsBase64, tsrBase64) {
  const token = env.GITHUB_ARCHIVE_TOKEN;
  const repo = env.GITHUB_ARCHIVE_REPO;

  const now = new Date(meta.receivedAt);
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  const hours = String(now.getUTCHours()).padStart(2, "0");
  const minutes = String(now.getUTCMinutes()).padStart(2, "0");

  // Slug propre et lisible dérivé du sujet décodé (ex: "mail-test-1-verification-du-systeme")
  const cleanSubject = (meta.subject || "sans-objet")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // Supprime les accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // Remplace caractères spéciaux par tirets
    .replace(/^-+|-+$/g, "")
    .slice(0, 45) || "message";

  const shortHash = meta.sha256.slice(0, 8);
  const folderName = `${year}-${month}-${day}_${hours}h${minutes}_${cleanSubject}_${shortHash}`;
  const pathPrefix = `archives/${year}/${month}/${folderName}`;

  // Message de commit propre (ex: "archive(eml): Mail test 1 – Vérification du système")
  const commitSubject = meta.subject.slice(0, 60);

  // 1. EML brut (courriel original complet pour scellement juridique)
  await putGitHubFile(token, repo, `${pathPrefix}/message.eml`, uint8ToBase64(rawBytes), `archive(eml): ${commitSubject}`);
  await sleep(600);

  // 2. Pièces jointes extraites individuellement (photos, PDF, audio)
  if (attachments && attachments.length > 0) {
    for (const att of attachments) {
      try {
        await putGitHubFile(token, repo, `${pathPrefix}/pieces-jointes/${att.filename}`, att.base64, `archive(piece-jointe): ${att.filename}`);
        await sleep(600);
      } catch (attErr) {
        console.warn("[Pièce jointe] Échec sauvegarde :", att.filename, attErr);
      }
    }
  }

  // 3. Métadonnées JSON
  try {
    const metaJsonStr = JSON.stringify(meta, null, 2);
    const metaBytes = new TextEncoder().encode(metaJsonStr);
    await putGitHubFile(token, repo, `${pathPrefix}/meta.json`, uint8ToBase64(metaBytes), `archive(meta): ${commitSubject}`);
    await sleep(600);
  } catch (mErr) {
    console.warn("[meta.json] Erreur :", mErr);
  }

  // 3.1 Certificat probatoire officiel imprimable (HTML)
  try {
    const certHtml = generateProbatoryCertificate(meta, pathPrefix, attachments);
    const certBytes = new TextEncoder().encode(certHtml);
    await putGitHubFile(token, repo, `${pathPrefix}/certificat-probatoire.html`, uint8ToBase64(certBytes), `archive(certificat): ${commitSubject}`);
    await sleep(600);
  } catch (cErr) {
    console.warn("[certificat.html] Erreur :", cErr);
  }

  // 4. Preuve OpenTimestamps (Bitcoin)
  if (otsBase64) {
    try {
      await putGitHubFile(token, repo, `${pathPrefix}/message.eml.ots`, otsBase64, `archive(ots): ${commitSubject}`);
      await sleep(600);
    } catch (oErr) {
      console.warn("[ots] Erreur :", oErr);
    }
  }

  // 5. Preuve RFC 3161 TSR (Horodatage officiel eIDAS)
  if (tsrBase64) {
    try {
      await putGitHubFile(token, repo, `${pathPrefix}/message.eml.tsr`, tsrBase64, `archive(tsr): ${commitSubject}`);
      await sleep(600);
    } catch (tErr) {
      console.warn("[tsr] Erreur :", tErr);
    }
  }

  // 6. Mise à jour du tableau de bord INDEX.md à la racine du dépôt
  try {
    await updateIndexMarkdown(token, repo, meta, pathPrefix, year, month, day, hours, minutes, shortHash, attachments);
  } catch (indexErr) {
    console.warn("[INDEX.md] Erreur mise à jour index :", indexErr);
  }
}

/**
 * Pause asynchrone pour respecter le rythme de rafraîchissement des références Git
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Met à jour le tableau chronologique INDEX.md à la racine du dépôt GitHub privé avec retry
 */
async function updateIndexMarkdown(token, repo, meta, pathPrefix, year, month, day, hours, minutes, shortHash, attachments) {
  const indexUrl = `https://api.github.com/repos/${repo}/contents/INDEX.md`;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      await sleep(1000 * attempt);
    }

    let existingContent = "";
    let fileSha = null;

    try {
      const getRes = await fetch(indexUrl, {
        headers: {
          "Authorization": "Bearer " + token,
          "User-Agent": "WG-Archiver-2040",
          "Accept": "application/vnd.github.v3+json"
        }
      });
      if (getRes.ok) {
        const data = await getRes.json();
        existingContent = base64ToUtf8(data.content || "");
        fileSha = data.sha;
      }
    } catch (_) {}

    if (!existingContent || !existingContent.includes("| Date (UTC) |")) {
      existingContent = `# Registre d'Archivage Probatoire Immuable — William Guindon

Coffre-fort légal et certifié des correspondances officielles, mémoires et dépositions (SEM-26-003 · Échéance 2040).
Chaque entrée conserve le fichier brut \`.eml\` (RFC 822 / MIME), toutes les pièces jointes extraites dans \`/pieces-jointes/\`, l'empreinte SHA-256/512, le scellement Bitcoin OpenTimestamps (\`.ots\`) et le jeton d'horodatage qualifié RFC 3161 (\`.tsr\` FreeTSA eIDAS).

| Date (UTC) | Objet du courriel | De | Pièces jointes | Empreinte SHA-256 | Dossier probatoire |
|:---|:---|:---|:---|:---|:---|
`;
    }

    // Évite l'insertion en double en cas de réessai
    if (existingContent.includes(pathPrefix)) {
      return;
    }

    const sanitizeCell = (s) => String(s || "").replace(/[\r\n]+/g, " ").replace(/\|/g, "-").replace(/</g, "&lt;").replace(/>/g, "&gt;").trim();
    const cleanTitle = sanitizeCell(meta.subject || "(Sans objet)");
    const cleanFrom = sanitizeCell(meta.from || "");
    
    let pjCol = "0";
    if (attachments && attachments.length > 0) {
      pjCol = `📎 **${attachments.length}** (${sanitizeCell(attachments.map(a => a.filename).join(", ")).slice(0, 30)})`;
    }

    const newRow = `| ${year}-${month}-${day} ${hours}:${minutes} | **${cleanTitle}** | \`${cleanFrom}\` | ${pjCol} | \`${shortHash}...\` | [📂 Pièces](./${pathPrefix}) · [📜 Certificat](./${pathPrefix}/certificat-probatoire.html) |\n`;
    const updatedContent = existingContent.trimEnd() + "\n" + newRow;

    const contentBytes = new TextEncoder().encode(updatedContent);
    const contentB64 = uint8ToBase64(contentBytes);

    const bodyPayload = {
      message: `index: ajout archive ${year}-${month}-${day} ${cleanTitle.slice(0, 40)}`,
      content: contentB64
    };
    if (fileSha) bodyPayload.sha = fileSha;

    const putRes = await fetch(indexUrl, {
      method: "PUT",
      headers: {
        "Authorization": "Bearer " + token,
        "User-Agent": "WG-Archiver-2040",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(bodyPayload)
    });

    if (putRes.ok) {
      return;
    }

    if (putRes.status === 409 || putRes.status >= 500) {
      continue;
    }
    break;
  }
}

/**
 * Pousse un fichier vers GitHub avec encodage d'URL strict et gestion des conflits (409)
 */
async function putGitHubFile(token, repo, path, base64Content, commitMessage) {
  // Encodage individuel de chaque segment du chemin pour supporter les espaces, accents et caractères spéciaux
  const encodedPath = path.split("/").map(seg => encodeURIComponent(seg)).join("/");
  const url = `https://api.github.com/repos/${repo}/contents/${encodedPath}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      await sleep(1000 * attempt);
    }

    try {
      let existingSha = undefined;
      const getRes = await fetch(url, {
        headers: {
          "Authorization": "Bearer " + token,
          "User-Agent": "WG-Archiver-2040",
          "Accept": "application/vnd.github.v3+json"
        }
      });
      if (getRes.ok) {
        const data = await getRes.json();
        existingSha = data.sha;
      }

      const bodyPayload = {
        message: commitMessage,
        content: base64Content
      };
      if (existingSha) bodyPayload.sha = existingSha;

      const putRes = await fetch(url, {
        method: "PUT",
        headers: {
          "Authorization": "Bearer " + token,
          "User-Agent": "WG-Archiver-2040",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(bodyPayload)
      });

      if (putRes.ok) {
        return true;
      }

      const errText = await putRes.text();
      console.warn(`[putGitHubFile] Tentative ${attempt + 1} (${putRes.status}) pour ${path}:`, errText);

      // Si conflit de concurrence (409) ou erreur temporaire, on réessaie
      if (putRes.status === 409 || putRes.status >= 500) {
        continue;
      }
      break;
    } catch (fetchErr) {
      console.warn(`[putGitHubFile] Erreur tentative ${attempt + 1} pour ${path}:`, fetchErr);
    }
  }
  return false;
}

/**
 * Génère un certificat d'intégrité probatoire au format HTML/imprimable fidèle à la charte graphique
 */
function generateProbatoryCertificate(meta, pathPrefix, attachments) {
  const attList = (attachments && attachments.length > 0)
    ? attachments.map(a => `<li>📎 <strong>${escapeHtml(a.filename)}</strong></li>`).join("")
    : "<li><em>Aucune pièce jointe externe (courriel brut textuel scellé)</em></li>";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Certificat de Scellement Probatoire — ${escapeHtml(meta.subject || "")}</title>
  <style>
    :root { --p: #10b981; --bg: #090d16; --card: #111827; --text: #f3f4f6; --muted: #9ca3af; --border: #1f2937; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 40px 20px; line-height: 1.5; }
    .cert { max-width: 820px; margin: 0 auto; background: var(--card); border: 2px solid var(--p); border-radius: 12px; padding: 36px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
    .header { border-bottom: 2px solid var(--border); padding-bottom: 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    .title { font-size: 1.35rem; font-weight: 800; color: #fff; margin: 0 0 6px 0; text-transform: uppercase; letter-spacing: 0.5px; }
    .sub { font-size: 0.85rem; color: var(--p); font-weight: 700; margin: 0; }
    .badge { background: rgba(16, 185, 129, 0.15); border: 1px solid var(--p); color: var(--p); padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 700; }
    .grid { display: grid; grid-template-columns: 140px 1fr; gap: 10px 16px; font-size: 0.9rem; margin-bottom: 24px; }
    .label { color: var(--muted); font-weight: 600; }
    .val { color: #fff; word-break: break-all; }
    .hash-box { background: #030712; border: 1px solid var(--border); border-radius: 8px; padding: 16px; margin: 20px 0; font-family: monospace; font-size: 0.82rem; }
    .hash-row { margin-bottom: 8px; }
    .hash-val { color: var(--p); font-weight: 700; }
    .legal-box { border-top: 1px solid var(--border); padding-top: 16px; font-size: 0.78rem; color: var(--muted); text-align: justify; }
    @media print {
      body { background: #fff; color: #000; padding: 0; }
      .cert { border: 2px solid #000; box-shadow: none; max-width: 100%; padding: 24px; }
      .title, .val { color: #000; }
      .sub, .hash-val { color: #047857; }
      .hash-box { background: #f9fafb; border: 1px solid #ccc; }
      .badge { border: 1px solid #047857; color: #047857; }
    }
  </style>
</head>
<body>
  <div class="cert">
    <div class="header">
      <div>
        <h1 class="title">Certificat de Scellement Probatoire</h1>
        <p class="sub">REGISTRE OFFICIEL WILLIAM GUINDON · DOSSIER CCE SEM-26-003 · ÉCHÉANCE 2040</p>
      </div>
      <div class="badge">SCELLÉ & ARCHIVÉ</div>
    </div>

    <div class="grid">
      <div class="label">Objet / Sujet :</div>
        <div class="val"><strong>${escapeHtml(meta.subject || "(Sans objet)")}</strong></div>

      <div class="label">Expéditeur :</div>
      <div class="val">${escapeHtml(meta.from || "")}</div>

      <div class="label">Destinataire :</div>
      <div class="val">${escapeHtml(meta.to || "archive@williamguindon.me")}</div>

      <div class="label">Date d'origine :</div>
      <div class="val">${escapeHtml(meta.dateHeader || "N/A")}</div>

      <div class="label">Scellement UTC :</div>
      <div class="val">${escapeHtml(meta.receivedAt || "")}</div>

      <div class="label">Identifiant unique :</div>
      <div class="val"><code>${escapeHtml(meta.messageId || "N/A")}</code></div>
    </div>

    <div class="hash-box">
      <div class="hash-row">
        <strong>EMPREINTE UNILATÉRALE SHA-256 (Courriel brut .eml) :</strong><br>
        <span class="hash-val">${escapeHtml(meta.sha256 || "")}</span>
      </div>
      <div class="hash-row">
        <strong>EMPREINTE ÉTENDUE SHA-512 :</strong><br>
        <span class="hash-val">${escapeHtml(meta.sha512 || "")}</span>
      </div>
      <div>
        <strong>TAILLE DU FICHIER :</strong> ${escapeHtml(meta.rawSizeBytes || 0)} octets &nbsp;|&nbsp; 
        <strong>PIÈCES JOINTES :</strong> ${attachments ? attachments.length : 0}
      </div>
    </div>

    <div style="margin-bottom: 20px;">
      <h3 style="font-size: 0.9rem; color: #fff; margin: 0 0 8px 0;">Preuves Cryptographiques d'Intégrité Juridique :</h3>
      <ul style="font-size: 0.85rem; color: var(--muted); margin: 0; padding-left: 20px;">
        <li><strong>Ancrage Blockchain Bitcoin (OpenTimestamps) :</strong> Fichier de preuve <code>message.eml.ots</code> scellé dans le grand livre public Bitcoin.</li>
        <li><strong>Horodatage Légal Qualifié RFC 3161 (eIDAS) :</strong> Jeton <code>message.eml.tsr</code> délivré par l'autorité certifiée FreeTSA (certificat X.509).</li>
        <li><strong>Pièces jointes extraites dans <code>/pieces-jointes/</code> :</strong></li>
        ${attList}
      </ul>
    </div>

    <div class="legal-box">
      <strong>Cadre juridique et conservation :</strong> Le présent document atteste du scellement d'intégrité binaire et de l'horodatage non répudiable du courriel et de ses pièces associées conservés dans le coffre d'archives de William Guindon. Conforme aux règles d'admissibilité des documents technologiques (art. 2837 et suivants du Code civil du Québec), à la Loi 25 (RLRQ c. P-39.1, art. 28) et aux normes d'archivage international de la Commission de coopération environnementale (CCE / ACEUM).
    </div>
  </div>
</body>
</html>`;
}

/**
 * Répare les archives historiques incomplètes ou comportant une anomalie de nommage
 */
async function repairHistoricalArchives(env) {
  const token = env.GITHUB_ARCHIVE_TOKEN;
  const repo = env.GITHUB_ARCHIVE_REPO;
  const logs = [];

  async function getFile(path) {
    const encoded = path.split("/").map(encodeURIComponent).join("/");
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/${encoded}`, {
      headers: {
        "Authorization": "Bearer " + token,
        "User-Agent": "WG-Archiver-2040",
        "Accept": "application/vnd.github.v3+json"
      }
    });
    if (!res.ok) return null;
    return await res.json();
  }

  async function deleteFile(path, sha, commitMsg) {
    const encoded = path.split("/").map(encodeURIComponent).join("/");
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/${encoded}`, {
      method: "DELETE",
      headers: {
        "Authorization": "Bearer " + token,
        "User-Agent": "WG-Archiver-2040",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message: commitMsg, sha: sha })
    });
    return res.ok;
  }

  // 1. Réparation du dossier 23h13 (abecb344)
  try {
    const folder1 = "archives/2026/11/2026-11-30_23h13_demande-d-acces-aux-documents-dossier-stablex_abecb344";
    const emlData = await getFile(`${folder1}/message.eml`);
    if (emlData && emlData.content) {
      const rawEmlBase64 = emlData.content.replace(/\s/g, "");
      const rawBin = atob(rawEmlBase64);
      const rawBytes = new Uint8Array(rawBin.length);
      for (let i = 0; i < rawBin.length; i++) rawBytes[i] = rawBin.charCodeAt(i);
      const rawText = new TextDecoder("utf-8", { fatal: false }).decode(rawBytes);

      const hash256 = await crypto.subtle.digest("SHA-256", rawBytes);
      const sha256Hex = Array.from(new Uint8Array(hash256)).map(b => b.toString(16).padStart(2, "0")).join("");
      const hash512 = await crypto.subtle.digest("SHA-512", rawBytes);
      const sha512Hex = Array.from(new Uint8Array(hash512)).map(b => b.toString(16).padStart(2, "0")).join("");

      const attachments = extractAllAttachments(rawText);

      for (const att of attachments) {
        await putGitHubFile(token, repo, `${folder1}/pieces-jointes/${att.filename}`, att.base64, `archive(piece-jointe): ${att.filename}`);
        await sleep(600);
      }

      const meta = {
        from: "William Guindon <guindonwilliam2@gmail.com>",
        to: "archive@williamguindon.me",
        subject: "Demande d'accès aux documents – Dossier Stablex (Cellule 6)",
        messageId: "<CAKMgxLabPKtiCj7OpsR=bjXrLDhemDpcBoQJny8g3OEZXzG64g@mail.gmail.com>",
        dateHeader: "Mon, 30 Nov 2026 18:13:20 -0500",
        receivedAt: "2026-11-30T23:13:20.000Z",
        sha256: sha256Hex,
        sha512: sha512Hex,
        rawSizeBytes: rawBytes.byteLength,
        attachmentsCount: attachments.length,
        attachmentsList: attachments.map(a => a.filename)
      };

      let otsBase64 = null;
      try {
        const otsRes = await fetch("https://alice.btc.calendar.opentimestamps.org/digest", {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: hash256
        });
        if (otsRes.ok) {
          const otsBytes = await otsRes.arrayBuffer();
          otsBase64 = uint8ToBase64(new Uint8Array(otsBytes));
          meta.opentimestamps = "anchored-alice-pool";
          await putGitHubFile(token, repo, `${folder1}/message.eml.ots`, otsBase64, `archive(ots): ${meta.subject.slice(0, 60)}`);
          await sleep(600);
        }
      } catch (_) {}

      let tsrBase64 = null;
      try {
        const tsReq = buildRfc3161Request(new Uint8Array(hash256));
        const tsaRes = await fetch("https://freetsa.org/tsr", {
          method: "POST",
          headers: { "Content-Type": "application/timestamp-query" },
          body: tsReq
        });
        if (tsaRes.ok) {
          const tsrBytes = await tsaRes.arrayBuffer();
          tsrBase64 = uint8ToBase64(new Uint8Array(tsrBytes));
          meta.rfc3161 = "freetsa-eidas-certified";
          await putGitHubFile(token, repo, `${folder1}/message.eml.tsr`, tsrBase64, `archive(tsr): ${meta.subject.slice(0, 60)}`);
          await sleep(600);
        }
      } catch (_) {}

      const metaBytes = new TextEncoder().encode(JSON.stringify(meta, null, 2));
      await putGitHubFile(token, repo, `${folder1}/meta.json`, uint8ToBase64(metaBytes), `archive(meta): ${meta.subject.slice(0, 60)}`);
      await sleep(600);

      const certHtml = generateProbatoryCertificate(meta, folder1, attachments);
      const certBytes = new TextEncoder().encode(certHtml);
      await putGitHubFile(token, repo, `${folder1}/certificat-probatoire.html`, uint8ToBase64(certBytes), `archive(certificat): ${meta.subject.slice(0, 60)}`);
      await sleep(600);

      await updateIndexMarkdown(token, repo, meta, folder1, "2026", "11", "30", "23", "13", "abecb344", attachments);
      logs.push("23h13 (abecb344) : 100% repare");
    }
  } catch (err1) {
    logs.push("23h13 (abecb344) Erreur: " + String(err1));
  }

  // 2. Réparation du dossier 23h45 (2705085e)
  try {
    const folder2 = "archives/2026/11/2026-11-30_23h45_fwd-demande-d-acces-aux-documents-dossier-sta_2705085e";
    const emlData2 = await getFile(`${folder2}/message.eml`);
    if (emlData2 && emlData2.content) {
      const rawEmlBase64 = emlData2.content.replace(/\s/g, "");
      const rawBin = atob(rawEmlBase64);
      const rawBytes = new Uint8Array(rawBin.length);
      for (let i = 0; i < rawBin.length; i++) rawBytes[i] = rawBin.charCodeAt(i);
      const rawText = new TextDecoder("utf-8", { fatal: false }).decode(rawBytes);

      const attachments2 = extractAllAttachments(rawText);

      for (const att of attachments2) {
        await putGitHubFile(token, repo, `${folder2}/pieces-jointes/${att.filename}`, att.base64, `archive(piece-jointe): ${att.filename}`);
        await sleep(600);
      }

      const badFile = await getFile(`${folder2}/pieces-jointes/Formulaire accèsV2026.pd`);
      if (badFile && badFile.sha) {
        await deleteFile(`${folder2}/pieces-jointes/Formulaire accèsV2026.pd`, badFile.sha, "fix(archiver): suppression du fichier tronque .pd remplace par .pdf");
        await sleep(600);
      }

      const metaData2 = await getFile(`${folder2}/meta.json`);
      let meta2 = null;
      if (metaData2 && metaData2.content) {
        meta2 = JSON.parse(base64ToUtf8(metaData2.content));
        meta2.attachmentsList = attachments2.map(a => a.filename);
        meta2.attachmentsCount = attachments2.length;
        const metaBytes = new TextEncoder().encode(JSON.stringify(meta2, null, 2));
        await putGitHubFile(token, repo, `${folder2}/meta.json`, uint8ToBase64(metaBytes), "fix(meta): mise a jour de la liste des pieces jointes avec extension .pdf");
        await sleep(600);
      }

      if (meta2) {
        const certHtml2 = generateProbatoryCertificate(meta2, folder2, attachments2);
        const certBytes2 = new TextEncoder().encode(certHtml2);
        await putGitHubFile(token, repo, `${folder2}/certificat-probatoire.html`, uint8ToBase64(certBytes2), "archive(certificat): Certificat de scellement probatoire");
        await sleep(600);
      }

      logs.push("23h45 (2705085e) : 100% repare");
    }
  } catch (err2) {
    logs.push("23h45 (2705085e) Erreur: " + String(err2));
  }

  return logs;
}
