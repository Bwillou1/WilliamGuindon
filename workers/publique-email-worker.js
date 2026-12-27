/**
 * Worker Email Routing : publique@williamguindon.me
 * - Accepte uniquement contact@williamguindon.me et guindonwilliam2@gmail.com
 *   (avec vérification SPF/DKIM pour bloquer toute usurpation d'adresse).
 * - Caviarde réellement tout texte en italique (<i>, <em>, font-style:italic) par ██████.
 * - Supprime expéditeur, heure/date et en-têtes de transfert Gmail.
 * - Insère le texte nettoyé directement dans wmail (D1 DB), sans aucun appel KV.
 */

const ALLOWED_SENDERS = new Set([
  "contact@williamguindon.me",
  "guindonwilliam2@gmail.com"
]);

const TARGET_MAILBOX = "contact@williamguindon.me";
const REDACT_MASK = "██████";

function decodeQuotedPrintable(input) {
  const cleaned = input.replace(/=\r?\n/g, "");
  const bytes = [];
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(cleaned.slice(i + 1, i + 3))) {
      bytes.push(parseInt(cleaned.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      const code = cleaned.charCodeAt(i);
      bytes.push(code & 0xff);
    }
  }
  try {
    return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
  } catch {
    return cleaned;
  }
}

function decodeBase64Utf8(input) {
  const b64 = input.replace(/\s+/g, "");
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return input;
  }
}

function splitHeadersAndBody(rawPart) {
  const idxCrLf = rawPart.indexOf("\r\n\r\n");
  const idxLf = rawPart.indexOf("\n\n");
  let sepIdx = -1;
  let sepLen = 0;
  if (idxCrLf !== -1 && (idxLf === -1 || idxCrLf < idxLf)) {
    sepIdx = idxCrLf;
    sepLen = 4;
  } else if (idxLf !== -1) {
    sepIdx = idxLf;
    sepLen = 2;
  }
  if (sepIdx === -1) return { headers: "", body: rawPart };
  return {
    headers: rawPart.slice(0, sepIdx),
    body: rawPart.slice(sepIdx + sepLen)
  };
}

function getHeader(headersText, name) {
  const unfolded = headersText.replace(/\r?\n[ \t]+/g, " ");
  const re = new RegExp(`^${name}:\\s*(.*)$`, "im");
  const m = unfolded.match(re);
  return m ? m[1].trim() : "";
}

function decodeBodyByHeaders(headersText, body) {
  const enc = getHeader(headersText, "Content-Transfer-Encoding").toLowerCase();
  if (enc.includes("quoted-printable")) return decodeQuotedPrintable(body);
  if (enc.includes("base64")) return decodeBase64Utf8(body);
  return body;
}

function extractParts(rawEmail) {
  const { headers, body } = splitHeadersAndBody(rawEmail);
  const ct = getHeader(headers, "Content-Type");
  const bMatch = ct.match(/boundary=(?:"([^"]+)"|([^;\s]+))/i);

  if (!bMatch) {
    const decoded = decodeBodyByHeaders(headers, body);
    const isHtml = /text\/html/i.test(ct);
    return {
      html: isHtml ? decoded : "",
      text: isHtml ? "" : decoded,
      attachments: { pdf: 0, image: 0, doc: 0 }
    };
  }

  const boundary = bMatch[1] || bMatch[2];
  const segments = body.split(`--${boundary}`);
  let html = "";
  let text = "";
  const attachments = { pdf: 0, image: 0, doc: 0 };

  for (const seg of segments) {
    const trimmed = seg.trim();
    if (!trimmed || trimmed === "--") continue;
    const sub = splitHeadersAndBody(seg.replace(/^\r?\n/, ""));
    const subCt = getHeader(sub.headers, "Content-Type");
    const subDisp = getHeader(sub.headers, "Content-Disposition");

    if (/multipart\//i.test(subCt)) {
      const nested = extractParts(seg.replace(/^\r?\n/, ""));
      if (!html && nested.html) html = nested.html;
      if (!text && nested.text) text = nested.text;
      attachments.pdf += nested.attachments.pdf;
      attachments.image += nested.attachments.image;
      attachments.doc += nested.attachments.doc;
    } else if (/text\/html/i.test(subCt) && !/^attachment/i.test(subDisp) && !html) {
      html = decodeBodyByHeaders(sub.headers, sub.body);
    } else if (/text\/plain/i.test(subCt) && !/^attachment/i.test(subDisp) && !text) {
      text = decodeBodyByHeaders(sub.headers, sub.body);
    } else if (/application\/(pgp-signature|pkcs7-signature)/i.test(subCt)) {
      // Ignorer les signatures cryptographiques mail
    } else if (/application\/pdf/i.test(subCt) || /\.pdf["']?/i.test(subCt + " " + subDisp)) {
      attachments.pdf += 1;
    } else if (/^image\//i.test(subCt)) {
      attachments.image += 1;
    } else if (/^attachment/i.test(subDisp) || /application\/|video\/|audio\/|text\/csv/i.test(subCt)) {
      attachments.doc += 1;
    }
  }
  return { html, text, attachments };
}

function formatAttachmentNotices(att) {
  const lines = [];
  if (att.pdf === 1) lines.push("[Un PDF joint]");
  else if (att.pdf > 1) lines.push(`[${att.pdf} PDF joints]`);
  if (att.image === 1) lines.push("[Une image jointe]");
  else if (att.image > 1) lines.push(`[${att.image} images jointes]`);
  if (att.doc === 1) lines.push("[Un document joint]");
  else if (att.doc > 1) lines.push(`[${att.doc} documents joints]`);
  return lines.join("\n");
}

function decodeHtmlEntities(str) {
  const named = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
  return str.replace(/&(nbsp|amp|lt|gt|quot|#39|#(\d+)|#x([0-9a-f]+));/gi, (m, key, dec, hex) => {
    if (dec) return String.fromCharCode(Number(dec));
    if (hex) return String.fromCharCode(parseInt(hex, 16));
    return named[key.toLowerCase()] ?? m;
  });
}

function redactAndStripHtml(html) {
  let s = html;
  let prev;
  // Supprimer scripts/styles éventuels en boucle jusqu'à stabilisation
  do {
    prev = s;
    s = s.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "");
  } while (s !== prev);
  // Remplacer tout contenu en italique (balises i, em ou style font-style:italic) par ██████
  s = s.replace(/<i\b[^>]*>[\s\S]*?<\/i\s*>/gi, REDACT_MASK);
  s = s.replace(/<em\b[^>]*>[\s\S]*?<\/em\s*>/gi, REDACT_MASK);
  s = s.replace(/<span\b[^>]*style=["'][^"']*font-style\s*:\s*italic[^"']*["'][^>]*>[\s\S]*?<\/span\s*>/gi, REDACT_MASK);

  // Conserver les sauts de ligne structurels avant de retirer les autres balises
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(/<\/(p|div|li|tr|h[1-6]|blockquote)\s*>/gi, "\n");
  s = s.replace(/<li\b[^>]*>/gi, "• ");
  do {
    prev = s;
    s = s.replace(/<[^>]*>/g, "");
  } while (s !== prev);
  s = decodeHtmlEntities(s);
  return s;
}

function cleanMetadataLines(text) {
  let s = text.replace(/\r\n/g, "\n").replace(/\u00A0/g, " ");

  // Supprimer les blocs d'en-tête de transfert Gmail / standard
  s = s.replace(/-{4,}\s*(?:Forwarded message|Message transféré)\s*-{4,}[\s\S]*?(?:\n\s*\n|$)/gi, "");

  // Filtrer les lignes de métadonnées isolées (expéditeur, destinataire, date/heure)
  const lines = s.split("\n").filter((line) => {
    const t = line.trim();
    if (/^(From|De|To|À|Cc|Bcc|Date|Sent|Envoyé|Subject|Objet|Reply-To)\s*:/i.test(t)) return false;
    if (/^(On|Le)\s+.{5,80}\s+(wrote|a écrit)\s*:$/i.test(t)) return false;
    return true;
  });

  s = lines.join("\n");
  // Couper la signature éventuelle ("-- ")
  const sigIdx = s.search(/\n--\s*\n/);
  if (sigIdx !== -1) s = s.slice(0, sigIdx);

  return s.replace(/\n{3,}/g, "\n\n").trim();
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sanitizeSubject(rawSubject) {
  const s = (rawSubject || "Texte caviardé")
    .replace(/^\s*((Re|Fwd|Fw|Tr|TR)\s*:\s*)+/gi, "")
    .trim();
  return s || "Texte caviardé";
}

const ARCHIVER_UA_RE = /(ia_archiver|archive\.org|wayback|savepagenow|heritrix|webarchive|curl|wget|python-requests|scrapy|httpx)/i;

const NO_ARCHIVE_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet"
};

async function sha256Hex(str) {
  const data = new TextEncoder().encode(str);
  const hashBuf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default {
  async fetch(request, env) {
    const ua = request.headers.get("User-Agent") || "";
    if (!ua || ARCHIVER_UA_RE.test(ua)) {
      return new Response("Erreur : accès refusé.", {
        status: 403,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...NO_ARCHIVE_HEADERS }
      });
    }

    const url = new URL(request.url);
    if (url.searchParams.get("json") === "1") {
      const nonce = request.headers.get("X-WMail-Nonce") || "";
      const proof = request.headers.get("X-WMail-Proof") || "";
      const ts = Number(nonce.split(".")[0] || 0);
      const ageMs = Math.abs(Date.now() - ts);

      if (!nonce || !proof || !Number.isFinite(ts) || ageMs > 15 * 60 * 1000) {
        return new Response(JSON.stringify({ error: "JavaScript requis pour afficher ce contenu." }), {
          status: 403,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...NO_ARCHIVE_HEADERS }
        });
      }

      const expected = await sha256Hex(`${nonce}:wmail-js-ok`);
      if (proof !== expected) {
        return new Response(JSON.stringify({ error: "JavaScript requis pour afficher ce contenu." }), {
          status: 403,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...NO_ARCHIVE_HEADERS }
        });
      }

      const { results } = await env.DB.prepare(
        `SELECT id, subject, body_text
         FROM emails
         WHERE mailbox = ? AND from_addr = 'publique@williamguindon.me'
         ORDER BY rowid DESC
         LIMIT 20`
      )
        .bind(TARGET_MAILBOX)
        .all();

      const items = (results || []).map((r) => ({
        id: r.id,
        subject: r.subject || "Texte caviardé",
        body: r.body_text || ""
      }));

      const payload = JSON.stringify({ items });
      const etag = `"${await sha256Hex(payload)}"`;
      const ifNoneMatch = request.headers.get("If-None-Match") || "";
      const cacheHeaders = {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "private, max-age=5, must-revalidate",
        "ETag": etag,
        ...NO_ARCHIVE_HEADERS
      };

      if (ifNoneMatch === etag) {
        return new Response(null, { status: 304, headers: cacheHeaders });
      }

      return new Response(payload, {
        status: 200,
        headers: cacheHeaders
      });
    }

    const nonce = `${Date.now()}.${crypto.randomUUID().slice(0, 12)}`;
    const htmlPage = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow, noarchive, nosnippet">
  <title>Texte public — William Guindon</title>
  <style>
    :root { color-scheme: light dark; }
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 24px 16px; background: #0b1117; color: #e2e8f0; }
    main { max-width: 780px; margin: 0 auto; display: grid; gap: 16px; }
    .card { background: #131c26; border: 1px solid #263445; border-radius: 12px; padding: 20px; }
    .err { background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.45); color: #fecaca; border-radius: 12px; padding: 18px 20px; font-weight: 600; }
    h2 { margin: 0 0 12px; font-size: 1.08rem; color: #f8fafc; }
    pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: inherit; line-height: 1.65; color: #cbd5e1; }
  </style>
</head>
<body>
  <noscript>
    <main><div class="err">Erreur : JavaScript est obligatoire pour afficher ce document.</div></main>
  </noscript>
  <main id="pub-list" style="display:none;"></main>
  <script>
  (function(){
    var NONCE = ${JSON.stringify(nonce)};
    var listEl = document.getElementById("pub-list");
    if (!listEl || !window.crypto || !window.crypto.subtle) {
      document.body.innerHTML = '<main><div class="err">Erreur : navigateur incompatible (JavaScript et WebCrypto requis).</div></main>';
      return;
    }
    listEl.style.display = "grid";
    var lastHash = "";
    function esc(s){
      return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    }
    function sha256(str){
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function(buf){
        return Array.from(new Uint8Array(buf)).map(function(b){ return b.toString(16).padStart(2, "0"); }).join("");
      });
    }
    function refresh(){
      sha256(NONCE + ":wmail-js-ok").then(function(proof){
        return fetch("/publique?json=1", {
          cache: "no-cache",
          headers: { "X-WMail-Nonce": NONCE, "X-WMail-Proof": proof }
        });
      }).then(function(r){
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).then(function(data){
        if (!data || !Array.isArray(data.items)) return;
        var sig = JSON.stringify(data.items);
        if (sig === lastHash) return;
        lastHash = sig;
        listEl.innerHTML = data.items.length
          ? data.items.map(function(it){ return '<article class="card"><h2>' + esc(it.subject) + '</h2><pre>' + esc(it.body) + '</pre></article>'; }).join("")
          : '<article class="card"><p>Aucun texte publié pour le moment.</p></article>';
      }).catch(function(){
        if (!lastHash) listEl.innerHTML = '<div class="err">Erreur : impossible de charger le contenu sans JavaScript valide.</div>';
      });
    }
    refresh();
    setInterval(refresh, 5000);
  })();
  </script>
</body>
</html>`;

    return new Response(htmlPage, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, max-age=300, must-revalidate",
        ...NO_ARCHIVE_HEADERS
      }
    });
  },

  async email(message, env) {
    const sender = (message.from || "").trim().toLowerCase();
    if (!ALLOWED_SENDERS.has(sender)) {
      message.setReject("550 5.7.1 Expéditeur non autorisé sur publique@williamguindon.me");
      return;
    }

    // Vérifier l'authentification SPF/DKIM afin d'empêcher l'usurpation d'adresse
    const authResults = (message.headers.get("Authentication-Results") || "").toLowerCase();
    const dkimOk = authResults.includes("dkim=pass");
    const spfOk = authResults.includes("spf=pass");
    if (!dkimOk && !spfOk) {
      message.setReject("550 5.7.1 Authentification SPF/DKIM requise");
      return;
    }

    const rawEmail = await new Response(message.raw).text();
    const { html, text, attachments } = extractParts(rawEmail);

    let cleanText = "";
    if (html) {
      cleanText = cleanMetadataLines(redactAndStripHtml(html));
    } else if (text) {
      // Fallback texte brut : caviarder aussi les segments *italique* ou _italique_
      const redactedPlain = text.replace(/(\*|_)([^\n*_]{1,200})\1/g, REDACT_MASK);
      cleanText = cleanMetadataLines(redactedPlain);
    }

    const attNotice = formatAttachmentNotices(attachments);
    if (attNotice) {
      cleanText = cleanText ? `${cleanText}\n\n${attNotice}` : attNotice;
    }

    if (!cleanText) {
      cleanText = "(Aucun texte exploitable après nettoyage.)";
    }

    const cleanSubject = sanitizeSubject(message.headers.get("Subject"));
    const cleanHtml = `<div style="font-family:system-ui,-apple-system,sans-serif;white-space:pre-wrap;line-height:1.6;">${escapeHtml(cleanText)}</div>`;
    const id = `pub-${crypto.randomUUID()}`;
    const dateOnly = new Date().toISOString().slice(0, 10);

    await env.DB.prepare(
      `INSERT INTO emails (id, mailbox, direction, from_addr, to_addr, cc_addr, subject, body_text, body_html, message_id, in_reply_to, is_read, is_archived, created_at)
       VALUES (?, ?, 'in', 'publique@williamguindon.me', 'publique@williamguindon.me', '', ?, ?, ?, '', '', 0, 0, ?)`
    )
      .bind(id, TARGET_MAILBOX, cleanSubject, cleanText, cleanHtml, dateOnly)
      .run();
  }
};
