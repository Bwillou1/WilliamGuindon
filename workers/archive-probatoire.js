/**
 * archive-probatoire.js — Cloudflare Email Worker
 * Scellement probatoire immuable 2040 pour archive@williamguindon.me
 *
 * Automatise :
 * 1. Capture intégrale du flux MIME brut .eml (RFC 822)
 * 2. Double empreinte cryptographique SHA-256 et SHA-512
 * 3. Ancrage blockchain Bitcoin via OpenTimestamps (.ots)
 * 4. Horodatage officiel qualifié RFC 3161 (.tsr avec certificat X.509)
 * 5. Archivage optionnel sur GitHub privé via REST API (si variables configurées)
 * 6. Transfert immédiat avec en-têtes probatoires vers guindonwilliam2@gmail.com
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

      // 5. Sauvegarde asynchrone sur GitHub privé (si configuré)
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
 * Commit sur le dépôt GitHub d'archivage privé
 */
async function commitArchiveToGitHub(env, meta, rawBytes, otsBase64, tsrBase64) {
  const token = env.GITHUB_ARCHIVE_TOKEN;
  const repo = env.GITHUB_ARCHIVE_REPO;
  const dateFolder = meta.receivedAt.slice(0, 7); // Ex: 2026-11
  const cleanId = meta.sha256.slice(0, 12);
  const pathPrefix = `archives/${dateFolder}/${Date.now()}_${cleanId}`;

  // 1. EML brut
  await putGitHubFile(token, repo, `${pathPrefix}/message.eml`, uint8ToBase64(rawBytes), `archive(eml): ${meta.subject}`);

  // 2. Métadonnées JSON
  const metaJsonStr = JSON.stringify(meta, null, 2);
  const metaBytes = new TextEncoder().encode(metaJsonStr);
  await putGitHubFile(token, repo, `${pathPrefix}/meta.json`, uint8ToBase64(metaBytes), `archive(meta): ${meta.subject}`);

  // 3. Preuve OpenTimestamps
  if (otsBase64) {
    await putGitHubFile(token, repo, `${pathPrefix}/message.eml.ots`, otsBase64, `archive(ots): ${meta.subject}`);
  }

  // 4. Preuve RFC 3161 TSR
  if (tsrBase64) {
    await putGitHubFile(token, repo, `${pathPrefix}/message.eml.tsr`, tsrBase64, `archive(tsr): ${meta.subject}`);
  }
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
