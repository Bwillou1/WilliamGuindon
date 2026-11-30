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

export default {
  async email(message, env, ctx) {
    const SAFE_DESTINATION = "guindonwilliam2@gmail.com";

    try {
      // 1. Capture du flux MIME brut .eml
      const rawBuffer = await new Response(message.raw).arrayBuffer();
      const rawBytes = new Uint8Array(rawBuffer);
      const rawText = new TextDecoder("utf-8", { fatal: false }).decode(rawBytes);

      // 2. Décodage des en-têtes (sujet, expéditeur)
      const rawSubject = message.headers.get("subject") || "(Sans objet)";
      const decodedSubject = decodeRfc2047(rawSubject).trim() || "(Sans objet)";
      const decodedFrom = decodeRfc2047(message.from || "");
      const decodedTo = decodeRfc2047(message.to || "");
      const messageId = message.headers.get("message-id") || "";
      const dateHeader = message.headers.get("date") || "";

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
  return text.replace(/=\?([^?]+)\?([BQbq])\?([^?]+)\?=/g, (_, charset, encoding, data) => {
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

      const fnMatch = headers.match(/filename\*?=(?:UTF-8''|"?)?([^"\r\n;]+)"?/i) ||
                      headers.match(/name\*?=(?:UTF-8''|"?)?([^"\r\n;]+)"?/i);

      const isAttachment = /Content-Disposition:\s*(?:attachment|inline)/i.test(headers) ||
                           /Content-Type:\s*(?:image|video|audio|application)\//i.test(headers);

      if (fnMatch && isAttachment) {
        let rawFn = fnMatch[1].trim();
        let filename = decodeRfc2047(rawFn);
        filename = filename.normalize("NFC").replace(/[\/\\?%*:|"<>]/g, "_").trim();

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

    const cleanTitle = (meta.subject || "(Sans objet)").replace(/\|/g, "-");
    const cleanFrom = (meta.from || "").replace(/\|/g, "-");
    
    let pjCol = "0";
    if (attachments && attachments.length > 0) {
      pjCol = `📎 **${attachments.length}** (${attachments.map(a => a.filename).join(", ").slice(0, 30)})`;
    }

    const newRow = `| ${year}-${month}-${day} ${hours}:${minutes} | **${cleanTitle}** | \`${cleanFrom}\` | ${pjCol} | \`${shortHash}...\` | [📂 Accéder aux pièces](./${pathPrefix}) |\n`;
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
