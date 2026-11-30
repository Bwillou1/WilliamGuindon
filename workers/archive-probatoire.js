/**
 * archive-probatoire.js — Cloudflare Email Worker
 * Scellement probatoire immuable 2040 pour archive@williamguindon.me
 *
 * Automatise :
 * 1. Capture intégrale du flux MIME brut .eml (RFC 822 avec toutes les pièces jointes)
 * 2. Double empreinte cryptographique SHA-256 et SHA-512
 * 3. Ancrage blockchain Bitcoin via OpenTimestamps (.ots)
 * 4. Horodatage légal qualifié RFC 3161 (.tsr avec certificat X.509 FreeTSA eIDAS)
 * 5. Classement hiérarchique clair : archives/AAAA/MM/AAAA-MM-JJ_Heure_Sujet_Hash/
 * 6. Mise à jour automatique d'un registre d'indexation central : INDEX.md
 * 7. Transfert immédiat vers guindonwilliam2@gmail.com avec en-têtes certifiés
 */

export default {
  async email(message, env, ctx) {
    const SAFE_DESTINATION = "guindonwilliam2@gmail.com";

    try {
      // 1. Capture du flux MIME brut .eml
      const rawBuffer = await new Response(message.raw).arrayBuffer();
      const rawBytes = new Uint8Array(rawBuffer);

      // 2. Empreintes cryptographiques (SHA-256 et SHA-512)
      const hashBuffer256 = await crypto.subtle.digest("SHA-256", rawBuffer);
      const sha256Hex = Array.from(new Uint8Array(hashBuffer256))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      const hashBuffer512 = await crypto.subtle.digest("SHA-512", rawBuffer);
      const sha512Hex = Array.from(new Uint8Array(hashBuffer512))
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

      const receivedAt = new Date().toISOString();
      const subject = message.headers.get("subject") || "(Sans objet)";
      const messageId = message.headers.get("message-id") || "";
      const dateHeader = message.headers.get("date") || "";

      const metadata = {
        from: message.from,
        to: message.to,
        subject: subject,
        messageId: messageId,
        dateHeader: dateHeader,
        receivedAt: receivedAt,
        sha256: sha256Hex,
        sha512: sha512Hex,
        rawSizeBytes: message.rawSize || rawBytes.byteLength
      };

      // 3. Ancrage décentralisé OpenTimestamps (Bitcoin)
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

      // 4. Horodatage légal qualifié RFC 3161 (FreeTSA eIDAS)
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

      // 5. Sauvegarde asynchrone sur GitHub privé avec arborescence structurée et INDEX.md
      if (env && env.GITHUB_ARCHIVE_TOKEN && env.GITHUB_ARCHIVE_REPO) {
        ctx.waitUntil((async () => {
          try {
            await commitArchiveToGitHub(env, metadata, rawBytes, otsBase64, tsrBase64);
          } catch (gitErr) {
            console.error("[GitHub Archive] Erreur commit :", gitErr);
          }
        })());
      }

      // 6. Transfert immédiat vers le mail principal avec en-têtes certifiés
      const forwardHeaders = new Headers();
      forwardHeaders.set("X-WG-Probatory-SHA256", sha256Hex);
      forwardHeaders.set("X-WG-Probatory-SHA512", sha512Hex);
      if (otsBase64) forwardHeaders.set("X-WG-OpenTimestamps", "Bitcoin-Anchored");
      if (tsrBase64) forwardHeaders.set("X-WG-RFC3161", "FreeTSA-Certified");
      forwardHeaders.set("X-WG-Archived-At", receivedAt);

      await message.forward(SAFE_DESTINATION, forwardHeaders);

    } catch (err) {
      console.error("[Email Archiver] Erreur critique :", err);
      // En cas d'erreur de traitement, on transfère tout de même pour ne jamais perdre un courriel
      try {
        await message.forward(SAFE_DESTINATION);
      } catch (_) {
        // En dernier recours
      }
    }
  }
};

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

  const certReq = new Uint8Array([0x01, 0x01, 0xff]); // certReq: true
  const version = new Uint8Array([0x02, 0x01, 0x01]); // v1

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

/**
 * Encodage base64 sûr en environnement Worker Edge
 */
function uint8ToBase64(bytes) {
  let binary = "";
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Décodage base64 en chaîne UTF-8 sûre
 */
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
 * Commit sur le dépôt GitHub d'archivage privé avec arborescence claire
 */
async function commitArchiveToGitHub(env, meta, rawBytes, otsBase64, tsrBase64) {
  const token = env.GITHUB_ARCHIVE_TOKEN;
  const repo = env.GITHUB_ARCHIVE_REPO;

  // Calcul d'un nom de dossier ultra-propre et ordonné
  const now = new Date(meta.receivedAt);
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  const hours = String(now.getUTCHours()).padStart(2, "0");
  const minutes = String(now.getUTCMinutes()).padStart(2, "0");

  // Slug lisible du sujet (sans accents, sans caractères bizarres, max 40 caractères)
  const cleanSubject = (meta.subject || "sans-objet")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "message";

  const shortHash = meta.sha256.slice(0, 8);
  const folderName = `${year}-${month}-${day}_${hours}h${minutes}_${cleanSubject}_${shortHash}`;
  const pathPrefix = `archives/${year}/${month}/${folderName}`;

  // 1. EML brut (contenant le texte et TOUTES les pièces jointes)
  await putGitHubFile(token, repo, `${pathPrefix}/message.eml`, uint8ToBase64(rawBytes), `archive(eml): ${meta.subject}`);

  // 2. Métadonnées JSON
  const metaJsonStr = JSON.stringify(meta, null, 2);
  const metaBytes = new TextEncoder().encode(metaJsonStr);
  await putGitHubFile(token, repo, `${pathPrefix}/meta.json`, uint8ToBase64(metaBytes), `archive(meta): ${meta.subject}`);

  // 3. Preuve OpenTimestamps (Bitcoin)
  if (otsBase64) {
    await putGitHubFile(token, repo, `${pathPrefix}/message.eml.ots`, otsBase64, `archive(ots): ${meta.subject}`);
  }

  // 4. Preuve RFC 3161 TSR (Horodatage officiel eIDAS)
  if (tsrBase64) {
    await putGitHubFile(token, repo, `${pathPrefix}/message.eml.tsr`, tsrBase64, `archive(tsr): ${meta.subject}`);
  }

  // 5. Mise à jour du tableau de bord INDEX.md à la racine du dépôt
  try {
    await updateIndexMarkdown(token, repo, meta, pathPrefix, year, month, day, hours, minutes, shortHash);
  } catch (indexErr) {
    console.warn("[INDEX.md] Erreur mise à jour index :", indexErr);
  }
}

/**
 * Met à jour le tableau chronologique INDEX.md à la racine du dépôt GitHub privé
 */
async function updateIndexMarkdown(token, repo, meta, pathPrefix, year, month, day, hours, minutes, shortHash) {
  const indexUrl = `https://api.github.com/repos/${repo}/contents/INDEX.md`;
  let existingContent = "";
  let fileSha = null;

  try {
    const getRes = await fetch(indexUrl, {
      headers: {
        "Authorization": `Bearer ${token}`,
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

  // Si INDEX.md n'existe pas encore, on initialise l'en-tête du tableau
  if (!existingContent || !existingContent.includes("| Date (UTC) |")) {
    existingContent = `# Registre d'Archivage Probatoire Immuable — William Guindon

Coffre-fort légal et certifié des correspondances officielles, mémoires et dépositions (SEM-26-003 · Échéance 2040).
Chaque entrée conserve le fichier brut \`.eml\` (RFC 822 / MIME avec toutes ses pièces jointes intactes), l'empreinte SHA-256/512, le scellement Bitcoin OpenTimestamps (\`.ots\`) et le jeton d'horodatage qualifié RFC 3161 (\`.tsr\` FreeTSA eIDAS).

| Date (UTC) | Objet du courriel | De | À | Empreinte SHA-256 | Dossier probatoire |
|:---|:---|:---|:---|:---|:---|
`;
  }

  const cleanTitle = (meta.subject || "(Sans objet)").replace(/\|/g, "-");
  const cleanFrom = (meta.from || "").replace(/\|/g, "-");
  const cleanTo = (meta.to || "").replace(/\|/g, "-");

  const newRow = `| ${year}-${month}-${day} ${hours}:${minutes} | **${cleanTitle}** | \`${cleanFrom}\` | \`${cleanTo}\` | \`${shortHash}...\` | [📂 Accéder aux pièces](./${pathPrefix}) |\n`;
  const updatedContent = existingContent.trimEnd() + "\n" + newRow;

  const contentBytes = new TextEncoder().encode(updatedContent);
  const contentB64 = uint8ToBase64(contentBytes);

  const bodyPayload = {
    message: `index: ajout archive ${year}-${month}-${day} ${cleanTitle}`,
    content: contentB64
  };
  if (fileSha) bodyPayload.sha = fileSha;

  await fetch(indexUrl, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "User-Agent": "WG-Archiver-2040",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(bodyPayload)
  });
}

async function putGitHubFile(token, repo, path, base64Content, commitMessage) {
  const url = `https://api.github.com/repos/${repo}/contents/${path}`;
  await fetch(url, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      "User-Agent": "WG-Archiver-2040",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: commitMessage,
      content: base64Content
    })
  });
}
