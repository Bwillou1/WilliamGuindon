/**
 * Migration/audit des pictogrammes first-party : npm run icons:check / icons:migrate.
 * Édite seulement les plages SVG/texte/affectation concernées, sans sérialiser les pages.
 * Les marques, signatures, citations et graphiques sont explicitement conservés.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { parseHTML } = require('linkedom');
const { parseDocument } = require('htmlparser2');
const acorn = require('acorn');
const icons = require('../assets/js/site-icons');
const map = require('./site-icons-map.json');
const ROOT = path.resolve(__dirname, '..');
const SVG = /<svg\b[^>]*>[\s\S]*?<\/svg>/gi;
const glyphKeys = Object.keys(icons.glyphs).sort((a, b) => b.length - a.length);
const escapeRE = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const GLYPH = new RegExp(glyphKeys.map(escapeRE).join('|') + '|&#(?:x[0-9a-f]+|[0-9]+);|&(?:times|check|rarr|larr);', 'giu');
const blockedTags = new Set(['script', 'style', 'title', 'textarea', 'pre', 'code', 'svg', 'blockquote']);
const quotedClasses = /\b(msg-bubble|fb-comment-bubble|mur-comment-text|comment-text|comment-body|card-body)\b/;

function sources() {
  return execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(file =>
    (file === 'style.css' || /^assets\/css\/[^/]+\.css$/.test(file)) ||
    (/\.html$/.test(file) && !/^(assets|pagefind|cosmic-space-background)\//.test(file)) ||
    (/^(assets\/js\/[^/]+|navbar|theme)\.js$/.test(file) && !/(min\.js|nostr-bundle|site-icons)/.test(file)));
}
function fingerprint(svg) {
  return Array.from(svg.children).filter(child => child.tagName.toLowerCase() !== 'title').map(child => child.tagName.toLowerCase() + ':' +
    Array.from(child.attributes).map(a => a.name + '=' + a.value.replace(/\s+/g, ' ').trim()).sort().join('|')).join(';');
}
const known = new Map();
for (const name of icons.names) {
  const key = fingerprint(parseHTML(icons.render(name)).document.firstElementChild);
  if (!known.has(key)) known.set(key, name);
}
function keyFor(svg) {
  const viewBox = svg.getAttribute('viewBox') || svg.getAttribute('viewbox') || '';
  return crypto.createHash('sha256').update(viewBox + ';' + fingerprint(svg)).digest('hex');
}
function updateOpening(raw, attributes) {
  let opening = raw.slice(0, raw.indexOf('>') + 1);
  for (const [key, value] of Object.entries(attributes)) {
    const re = new RegExp('\\s' + escapeRE(key) + '=(?:"[^"]*"|\'[^\']*\')', 'i');
    const attr = ` ${key}="${String(value).replace(/"/g, '&quot;')}"`;
    opening = re.test(opening) ? opening.replace(re, attr) : opening.replace(/>$/, attr + '>');
  }
  return opening;
}
function migrateSvgValue(raw, preferredName) {
  const svg = parseHTML(raw).document.firstElementChild;
  const marker = svg.getAttribute('data-wg-icon');
  if (marker && (!preferredName || marker === preferredName)) {
    if (marker === '${iconNames[name] || iconNames.shield}' || marker === "${isSuccess ? 'check' : 'alert-circle'}") return { raw, kind: 'generated' };
    if (!icons.names.includes(marker)) return { raw, kind: 'unknown', reason: 'nom SVG inconnu : ' + marker };
    const expected = parseHTML(icons.render(marker)).document.firstElementChild;
    if (fingerprint(svg) !== fingerprint(expected)) return { raw, kind: 'unknown', reason: 'géométrie non canonique : ' + marker };
    return { raw, kind: 'canonical' };
  }
  const key = keyFor(svg);
  if (map.dynamic[key]) return { raw, kind: 'unknown', reason: 'générateur à migrer : ' + map.dynamic[key] };
  const preserve = map.preserve[key];
  if (preserve) return { raw: updateOpening(raw, { 'data-wg-preserve': preserve }) + raw.slice(raw.indexOf('>') + 1), kind: 'preserved' };
  const name = preferredName || map.legacy[key] || known.get(fingerprint(svg));
  if (!name) return { raw, kind: 'unknown', reason: 'géométrie sans correspondance ' + key };
  const canonical = icons.render(name);
  const shape = canonical.slice(canonical.indexOf('>') + 1, canonical.lastIndexOf('</svg>'));
  const oldClasses = (svg.getAttribute('class') || '').split(/\s+/).filter(c => !c.startsWith('fmt-light-'));
  const cls = [...new Set([...oldClasses, ...parseHTML(canonical).document.firstElementChild.getAttribute('class').split(/\s+/)])].filter(Boolean).join(' ');
  let color = svg.getAttribute('stroke') || svg.getAttribute('fill');
  if (!color || color === 'none' || name.startsWith('format-')) color = 'currentColor';
  const attrs = { class: cls, 'data-wg-icon': name, viewBox: '0 0 24 24', fill: 'none', stroke: color,
    'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', focusable: 'false' };
  if (!svg.getAttribute('aria-label') && !svg.getAttribute('role')) attrs['aria-hidden'] = 'true';
  let opening = updateOpening(raw, attrs);
  // Les anciennes icônes pleines conservent leur couleur, pas leur remplissage opaque.
  if (svg.getAttribute('style')) {
    const oldStyle = svg.getAttribute('style');
    let style = oldStyle.replace(/\bfill\s*:\s*([^;]+)/g, (_all, value) => {
      if (value.trim() !== 'none' && !/\bstroke\s*:/.test(oldStyle)) attrs.stroke = value.trim();
      return 'fill:none';
    }).replace(/\bstroke-width\s*:\s*[^;]+/g, 'stroke-width:1.75');
    opening = updateOpening(opening, { style, stroke: attrs.stroke });
  }
  return { raw: opening + shape + '</svg>', kind: 'migrated' };
}
function migrateSvg(input, preferredName) {
  // Les littéraux JS entre guillemets doubles échappent les attributs du SVG.
  const entityQuoted = /&quot;/.test(input);
  const decoded = entityQuoted ? input.replace(/&quot;/g, '"') : input;
  const escaped = /<svg\b[^>]*\\"/.test(decoded);
  const raw = escaped ? decoded.replace(/\\"/g, '"') : decoded;
  const result = migrateSvgValue(raw, preferredName);
  if (result.raw === raw) result.raw = input;
  else {
    if (escaped) result.raw = result.raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    if (entityQuoted) result.raw = result.raw.replace(/"/g, '&quot;');
  }
  return result;
}

function parents(node) {
  const result = []; for (let p = node.parent; p && p.name; p = p.parent) result.push(p); return result;
}
function decodeGlyph(raw) {
  if (/^&#/i.test(raw)) {
    const body = raw.slice(2, -1); const n = parseInt(body.replace(/^x/i, ''), /^x/i.test(body) ? 16 : 10);
    try { return String.fromCodePoint(n); } catch (_) { return raw; }
  }
  return ({ '&times;': '×', '&check;': '✓', '&rarr;': '→', '&larr;': '←' })[raw.toLowerCase()] || raw.replace(/\uFE0F/g, '');
}
function protectedText(node) {
  const ancestors = parents(node);
  if (ancestors.some(p => blockedTags.has(p.name) || p.attribs?.contenteditable === 'true' || p.attribs?.['data-wg-preserve'])) return true;
  // Les contenus fournis/cités ne sont jamais des commandes de l'interface.
  return ancestors.some(p => quotedClasses.test(p.attribs?.class || '')) &&
    !ancestors.some(p => p.name === 'button' || p.name === 'a' || /\b(readme|press-card-body|msg-avatar|cava|cacts)\b/.test(p.attribs?.class || ''));
}
function textEdits(node, output) {
  if (node.type !== 'text' || protectedText(node)) return;
  const ancestors = parents(node);
  const control = ancestors.find(p => ['button', 'a'].includes(p.name) || p.attribs?.role === 'button');
  for (const m of node.data.matchAll(GLYPH)) {
    const glyph = decodeGlyph(m[0]);
    let name = icons.glyphs[glyph];
    if (!name) continue;
    if (['×', '+', '-', '−', '…'].includes(glyph) && (!control || node.data.trim() !== m[0])) continue;
    // Garder les opérateurs mathématiques dans le texte documentaire.
    if (['→', '←', '↑', '↓', '›', '‹'].includes(glyph) && !control) continue;
    if (glyph === '▶' && control && /cal-next|next|suivant/i.test(Object.values(control.attribs || {}).join(' '))) name = 'chevron-right';
    if (glyph === '⬆' && control && /haut|top/i.test(node.data + Object.values(control.attribs || {}).join(' '))) name = 'arrow-up';
    if (glyph === '📄' && control?.name === 'a') name = icons.resolve(control.attribs.href, control.attribs.type);
    let markup = icons.render(name, 16).replace('class="wg-icon', 'class="wg-inline-icon wg-icon');
    // Le titre existant reste le nom accessible des commandes contenant uniquement une icône.
    if (control && node.data.trim().replace(/\uFE0F/g, '') === glyph && !control.attribs['aria-label'] && !control.attribs.title) {
      const labels = { close: 'Fermer', 'chevron-left': 'Précédent', 'chevron-right': 'Suivant', play: 'Lire', pause: 'Pause' };
      markup = markup.replace('aria-hidden="true"', 'role="img" aria-label="' + (labels[name] || name) + '"');
    }
    const withVS = node.data.slice(m.index + m[0].length).startsWith('\uFE0F') ? 1 : 0;
    output.push({ start: node.startIndex + m.index, end: node.startIndex + m.index + m[0].length + withVS, text: markup, kind: 'glyph' });
  }
}
function visit(node, fn) { fn(node); if (node.children) for (const child of node.children) visit(child, fn); }
function hasGlyph(value) { GLYPH.lastIndex = 0; return typeof value === 'string' && Array.from(value.matchAll(GLYPH)).some(m => icons.glyphs[decodeGlyph(m[0])]); }
function applyEdits(source, edits) {
  let result = source;
  const sorted = [...edits].sort((a, b) => b.start - a.start);
  for (const edit of sorted) result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  return result;
}
function fragment(source) {
  const edits = [];
  const doc = parseDocument(source, { withStartIndices: true, withEndIndices: true, decodeEntities: false });
  visit(doc, node => textEdits(node, edits));
  return applyEdits(source, edits);
}
function jsLabelEdits(source, offset = 0, setters = true) {
  const edits = []; let ast;
  try { ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); }
  catch (error) { return { edits, error: error.message }; }
  function walk(n) {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'ConditionalExpression' && n.consequent?.type === 'CallExpression' && n.consequent.callee?.property?.name === 'setLabel') return;
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed && n.left.property.name === 'innerHTML') {
      const htmlLabels = expression => {
        if (expression.type === 'Literal' && typeof expression.value === 'string' && !/<\/?[a-z][^>]*>/i.test(expression.value) && hasGlyph(expression.value)) {
          const value = fragment('<button>' + expression.value + '</button>').slice(8, -9);
          if (value !== expression.value) edits.push({ start: offset + expression.start, end: offset + expression.end, text: JSON.stringify(value), kind: 'markup' });
        } else if (expression.type === 'ConditionalExpression') {
          htmlLabels(expression.consequent); htmlLabels(expression.alternate);
        } else if (expression.type === 'BinaryExpression' && expression.operator === '+') {
          htmlLabels(expression.left); htmlLabels(expression.right);
        }
      };
      htmlLabels(n.right);
    }
    if (n.type === 'Literal' && typeof n.value === 'string' && /<\/?[a-z][^>]*>/i.test(n.value) && hasGlyph(n.value)) {
      const value = fragment(n.value);
      if (value !== n.value) edits.push({ start: offset + n.start, end: offset + n.end, text: JSON.stringify(value), kind: 'markup' });
      return;
    }
    if (n.type === 'TemplateLiteral' && n.quasis.some(q => /<\/?[a-z]/i.test(q.value.raw))) {
      for (const q of n.quasis) {
        const value = fragment(q.value.raw);
        if (value !== q.value.raw) edits.push({ start: offset + q.start, end: offset + q.end, text: value, kind: 'markup' });
      }
      n.expressions.forEach(walk);
      return;
    }
    if (setters && n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'MemberExpression' &&
      !n.left.computed && ['textContent', 'innerText'].includes(n.left.property.name)) {
      let found = false;
      const literals = x => { if (!x || typeof x !== 'object') return; if (x.type === 'Literal' && hasGlyph(x.value)) found = true; for (const [key, value] of Object.entries(x)) if (key !== 'parent') { if (Array.isArray(value)) value.forEach(literals); else if (value && typeof value === 'object') literals(value); } };
      literals(n.right);
      const target = source.slice(n.left.object.start, n.left.object.end);
      if (found || /toast|btn|button|toggle|label|status|feedback|badge|banner/i.test(target)) {
        const rhs = source.slice(n.right.start, n.right.end);
        edits.push({ start: offset + n.start, end: offset + n.end, text: `(window.WGIcons ? window.WGIcons.setLabel(${target}, ${rhs}) : ${target}.${n.left.property.name} = ${rhs})`, kind: 'label' });
        return;
      }
    }
    for (const [key, value] of Object.entries(n)) if (key !== 'parent') { if (Array.isArray(value)) value.forEach(walk); else if (value && typeof value === 'object') walk(value); }
  }
  walk(ast); return { edits };
}
function migrate(source, filename) {
  const edits = [], unknown = [], parseErrors = [], knownScriptErrors = [], knownHandlerErrors = [];
  const styleSources = filename.endsWith('.css') ? [source] : filename.endsWith('.html') ?
    Array.from(source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi), m => m[1]) : [];
  for (const css of styleSources) for (const m of css.matchAll(/\bcontent\s*:\s*(["'])(.*?)\1/g)) {
    const remaining = Array.from(m[2]).filter(c => icons.glyphs[c] && !['-', '+', '…'].includes(c));
    if (remaining.length) unknown.push({ file: filename, reason: 'pictogramme CSS à remplacer par un masque SVG : ' + remaining.join('') });
  }
  if (filename.endsWith('.css')) return { source, edits, unknown, parseErrors, knownScriptErrors, knownHandlerErrors };
  const preferred = new Map();
  if (filename.endsWith('.html')) {
    const doc = parseDocument(source, { withStartIndices: true, withEndIndices: true, decodeEntities: false });
    visit(doc, node => {
      if (node.name !== 'svg') return;
      const ancestors = parents(node);
      const row = ancestors.find(p => p.attribs?.['data-fullpath']);
      const link = ancestors.find(p => p.name === 'a' && p.attribs?.href);
      const target = row?.attribs['data-fullpath'] || link?.attribs.href;
      if (!target || /\$\{/.test(target)) return;
      const svg = parseHTML(source.slice(node.startIndex, node.endIndex + 1)).document.firstElementChild;
      const current = svg.getAttribute('data-wg-icon') || map.legacy[keyFor(svg)] || known.get(fingerprint(svg));
      if (!current || !/^(file-|format-)/.test(current)) return;
      const name = icons.resolve(target.replace(/&amp;/g, '&'), link?.attribs.type);
      if (row || (name !== 'file-text' && name !== 'file-code')) preferred.set(node.startIndex, name);
    });
  }
  for (const m of source.matchAll(SVG)) {
    const result = migrateSvg(m[0], preferred.get(m.index));
    if (result.kind === 'unknown') unknown.push({ file: filename, line: source.slice(0, m.index).split('\n').length, reason: result.reason });
    if (result.raw !== m[0]) edits.push({ start: m.index, end: m.index + m[0].length, text: result.raw, kind: result.kind });
  }
  const svgEdits = edits.splice(0);
  source = applyEdits(source, svgEdits);
  if (filename.endsWith('.html')) {
    const doc = parseDocument(source, { withStartIndices: true, withEndIndices: true, decodeEntities: false });
    visit(doc, node => {
      textEdits(node, edits);
      if (node.attribs && Object.keys(node.attribs).some(key => /^on[a-z]+$/i.test(key))) {
        let end = node.startIndex, quote = null;
        for (; end < source.length; end++) {
          const char = source[end];
          if (quote) { if (char === quote) quote = null; }
          else if (char === '"' || char === "'") quote = char;
          else if (char === '>') break;
        }
        const opening = source.slice(node.startIndex, end + 1);
        for (const attr of opening.matchAll(/\b(on[a-z]+)\s*=\s*("[^"]*"|'[^']*')/gi)) {
          const value = parseHTML('<button ' + attr[0] + '></button>').document.firstElementChild.getAttribute(attr[1]);
          const result = jsLabelEdits(value);
          if (result.error) {
            const key = filename + ':' + crypto.createHash('sha256').update(value).digest('hex');
            const previous = map.baselineHandlerErrors?.[key];
            const issue = { file: filename, line: source.slice(0, node.startIndex).split('\n').length, reason: previous || result.error };
            (previous ? knownHandlerErrors : parseErrors).push(issue);
            continue;
          }
          if (!result.edits.length) continue;
          const updated = applyEdits(value, result.edits).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
          const begin = node.startIndex + attr.index + attr[0].indexOf(attr[2]);
          edits.push({ start: begin, end: begin + attr[2].length, text: '"' + updated + '"', kind: 'label' });
        }
      }
      if (node.name === 'script' && !node.attribs?.src && (!node.attribs?.type || /^(module|text\/javascript|application\/javascript)$/.test(node.attribs.type))) {
        for (const child of node.children || []) if (child.type === 'text') {
          const result = jsLabelEdits(child.data, child.startIndex); edits.push(...result.edits);
          if (result.error) {
            const hash = crypto.createHash('sha256').update(child.data.replace(SVG, '<svg/>')).digest('hex');
            const previous = map.baselineScriptErrors?.[filename + ':' + hash];
            const issue = { file: filename, line: source.slice(0, child.startIndex).split('\n').length, reason: previous || result.error };
            (previous ? knownScriptErrors : parseErrors).push(issue);
          }
        }
      }
    });
  } else {
    const result = jsLabelEdits(source, 0, !filename.endsWith('security-guard.js')); edits.push(...result.edits);
    if (result.error) parseErrors.push({ file: filename, reason: result.error });
  }
  // Une affectation setLabel englobante peut contenir des SVG : conserver les edits les plus intérieurs.
  const sorted = edits.sort((a, b) => a.start - b.start || b.end - a.end);
  const disjoint = sorted.filter(edit => !sorted.some(other => other !== edit && other.start <= edit.start && other.end >= edit.end && other.kind === 'label'));
  let result = source;
  for (const edit of disjoint.reverse()) result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  return { source: result, edits: [...svgEdits, ...disjoint], unknown, parseErrors, knownScriptErrors, knownHandlerErrors };
}
function run(write = false) {
  const report = { files: 0, changes: 0, svg: 0, glyphs: 0, labels: 0, unknown: [], parseErrors: [], knownScriptErrors: [], knownHandlerErrors: [] };
  for (const filename of sources()) {
    const source = fs.readFileSync(path.join(ROOT, filename), 'utf8');
    const result = migrate(source, filename);
    report.unknown.push(...result.unknown); report.parseErrors.push(...result.parseErrors); report.knownScriptErrors.push(...result.knownScriptErrors); report.knownHandlerErrors.push(...result.knownHandlerErrors);
    for (const edit of result.edits) { if (edit.kind === 'glyph') report.glyphs++; else if (edit.kind === 'label' || edit.kind === 'markup') report.labels++; else report.svg++; }
    report.files++;
    if (source !== result.source) { report.changes++; if (write) fs.writeFileSync(path.join(ROOT, filename), result.source); }
  }
  return report;
}
module.exports = { migrate, migrateSvg, run, sources, protectedText, keyFor };
if (require.main === module) {
  const report = run(process.argv.includes('--write'));
  console.log(JSON.stringify(report, null, 2));
  if (report.unknown.length || report.parseErrors.length || (!process.argv.includes('--write') && report.changes)) process.exitCode = 1;
}
