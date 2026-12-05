// Migration des événements de la page d'accueil (Svelte) vers Strapi.
//
// Usage (depuis la racine du dépôt, Node 22+) :
//   cd scripts/migration && npm install                              # une fois : bibliothèques TipTap (MIT)
//   node scripts/migration/evenements.mjs --dry                      # affiche le HTML intermédiaire, n'envoie rien
//   STRAPI_TOKEN=... node scripts/migration/evenements.mjs --reset   # supprime les événements existants puis importe
//   ... --apply-dates   # fixe created_at/published_at d'après l'historique Git (Postgres du Compose local)
//
// Variables : STRAPI_URL (défaut http://127.0.0.1:1337), STRAPI_TOKEN (jeton API « full access »).

import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { generateJSON } from '@tiptap/html/server';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PAGE = path.join(ROOT, 'src/routes/(app)/+page.svelte');
const STRAPI = process.env.STRAPI_URL ?? 'http://127.0.0.1:1337';
const TOKEN = process.env.STRAPI_TOKEN;
const DRY = process.argv.includes('--dry');
const RESET = process.argv.includes('--reset');
const APPLY_DATES = process.argv.includes('--apply-dates');

// Sous un bandeau donné, les dates à partir de cet index (0 = première) deviennent des événements à part entière.
const STANDALONE_FROM = { 'Champ Libre 2024': 1 };

// Strapi ferme les connexions inactives après quelques secondes : on retente si le serveur a coupé la connexion réutilisée.
async function http(url, opts) {
  for (let essai = 1; ; essai++) {
    try {
      return await fetch(url, opts);
    } catch (e) {
      if (essai >= 3) throw e;
    }
  }
}

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf' };

if (!DRY && !TOKEN) throw new Error('STRAPI_TOKEN est requis (ou utiliser --dry)');

const source = await readFile(PAGE, 'utf8');

// --- imports d'images / PDF : variable -> chemin du fichier source
const assets = {};
for (const m of source.matchAll(/import\s+(\w+)\s+from\s+"#lib\/(images\/[^"]+)"/g)) assets[m[1]] = `src/lib/${m[2]}`;

// --- médias : envoi dans la médiathèque Strapi (un seul envoi par fichier, réutilisé s'il existe déjà)
const uploaded = new Map();
async function upload(relPath) {
  if (uploaded.has(relPath)) return uploaded.get(relPath);
  const name = path.basename(relPath);
  let file;
  if (DRY) {
    file = { url: `/uploads/${name}`, id: 0 };
  } else {
    const auth = { Authorization: `Bearer ${TOKEN}` };
    const found = await (await http(`${STRAPI}/api/upload/files?filters[name][$eq]=${encodeURIComponent(name)}&pagination[pageSize]=1`, { headers: auth })).json();
    if (Array.isArray(found) && found.length) {
      file = found[0];
    } else {
      const buf = await readFile(path.join(ROOT, relPath));
      const ext = path.extname(relPath).slice(1).toLowerCase();
      const fd = new FormData();
      fd.append('files', new Blob([buf], { type: MIME[ext] ?? 'application/octet-stream' }), name);
      const res = await http(`${STRAPI}/api/upload`, { method: 'POST', headers: auth, body: fd });
      if (!res.ok) throw new Error(`Upload ${relPath} : ${res.status} ${await res.text()}`);
      file = (await res.json())[0];
    }
  }
  uploaded.set(relPath, file);
  return file;
}

// --- HTML -> JSON TipTap (format de stockage du plugin d'édition)
const StrapiImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      'data-align': { default: null },
      'data-asset-id': { default: null, parseHTML: (el) => Number(el.getAttribute('data-asset-id')) || null },
      caption: { default: null },
    };
  },
});
const EXTENSIONS = [StarterKit.configure({ heading: { levels: [2, 3] } }), StrapiImage];
const toDoc = (html) => JSON.stringify(generateJSON(html, EXTENSIONS));

const strip = (s) => s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/"/g, '&quot;');

// --- découpage de la page en événements
const markup = source.split('</svelte:head>')[1];
const bannerRe = /<h1 class="frankie[^"]*bg-atl-black[^"]*">([\s\S]*?)<\/h1>/g;
const banners = [...markup.matchAll(bannerRe)].map((m) => ({ start: m.index, end: m.index + m[0].length, title: m[1] }));
const dateRe = /<span class="frankie text-atl-black[^"]*">/g;
const redRe = /<span class="frankie text-atl-red[^"]*">([\s\S]*?)<\/span>/;

const events = [];
banners.forEach((b, i) => {
  let body = markup.slice(b.end, i + 1 < banners.length ? banners[i + 1].start : markup.length);
  body = body.replace(/<div class="text-center flex justify-center my-16">[\s\S]*?<\/div>\s*$/, ''); // portrait décoratif de fin de page
  const bannerText = strip(b.title.replace(/<br\s*\/?>/g, ' — '));
  const dates = [...body.matchAll(dateRe)].map((m) => m.index);
  const from = Object.entries(STANDALONE_FROM).find(([k]) => bannerText.startsWith(k))?.[1];
  if (from === undefined || dates.length <= from) {
    events.push({ title: bannerText, gitKey: strip(b.title.split(/<br/)[0]), html: body });
    return;
  }
  events.push({ title: bannerText, gitKey: strip(b.title.split(/<br/)[0]), html: body.slice(0, dates[from]) });
  for (let k = from; k < dates.length; k++) {
    let seg = body.slice(dates[k], k + 1 < dates.length ? dates[k + 1] : body.length);
    const red = seg.match(redRe);
    const title = strip(red[1].replace(/<a\b[^>]*>\s*<Icon[^>]*\/>\s*<\/a>/g, '')).replace(/^«\s*|\s*»$/g, '');
    seg = seg.replace(redRe, ''); // le sous-titre devient le titre de l'événement
    events.push({ title, gitKey: title.slice(-40), html: seg });
  }
});

// --- conversion HTML Svelte -> HTML propre, sans classes Tailwind
async function convert(html) {
  let h = html.replace(/<!--[\s\S]*?-->/g, '');

  // images : remplacées par des repères, puis transformées en <figure>
  const imgs = [];
  h = h.replace(/<img\b([^>]*?)\/?>/g, (_, attrs) => {
    imgs.push({
      src: attrs.match(/src=\{(\w+)\}/)?.[1],
      alt: attrs.match(/alt="([^"]*)"/)?.[1] ?? '',
      cls: attrs.match(/class="([^"]*)"/)?.[1] ?? '',
    });
    return `@@IMG${imgs.length - 1}@@`;
  });
  h = h.replace(/<div class="flex justify-center">\s*(@@IMG\d+@@)\s*<\/div>/g, '$1');
  h = h.replace(/<a\b([^>]*)>\s*(@@IMG\d+@@)\s*<\/a>/g, (_, a, tok) => `${tok.slice(0, -2)}|${a.match(/href="([^"]*)"/)[1]}@@`);
  h = h.replace(/(<p\b[^>]*>)\s*(@@IMG\d+(?:\|[^@]*)?@@)/g, '$2$1'); // image sortie du paragraphe

  // icônes de carte
  h = h.replace(/<a\b[^>]*>\s*<Icon\b[^>]*\/>\s*<\/a>/g, '');

  // titres
  h = h.replace(/<span class="frankie text-atl-black[^"]*">([\s\S]*?)<\/span>/g, (_, t) => `<h2>${strip(t)}</h2>`);
  h = h.replace(/<span class="frankie text-atl-red[^"]*">([\s\S]*?)<\/span>/g, (_, t) => `<h3>${t.replace(/\s+/g, ' ').trim()}</h3>`);
  h = h.replace(/<h2 class="[^"]*text-atl-red[^"]*">([\s\S]*?)<\/h2>/g, (_, t) => `<p><strong>${t.trim()}</strong></p>`);

  // paragraphes
  h = h.replace(/<p class="([^"]*)">([\s\S]*?)<\/p>/g, (_, cls, inner) => {
    let t = inner.trim();
    if (/\bitalic\b/.test(cls)) t = `<em>${t}</em>`;
    if (/\bfont-bold\b/.test(cls)) t = `<strong>${t}</strong>`;
    return `<p>${t}</p>`;
  });

  // liens
  const docs = [];
  h = h.replace(/<a\s+([^>]*)>/g, (_, attrs) => {
    let href = attrs.match(/href="([^"{][^"]*)"/)?.[1];
    const vm = attrs.match(/href="\{(\w+)\}"|href=\{(\w+)\}/);
    const v = vm?.[1] ?? vm?.[2];
    if (v) {
      docs.push(v);
      href = `@@DOC${v}@@`;
    }
    if (!href) throw new Error(`Lien sans href : ${attrs}`);
    if (!/^(https?:|tel:|mailto:|\/|@@)/.test(href)) href = `/${href}`;
    return /^https?:/.test(href) || v
      ? `<a href="${href}" target="_blank" rel="noopener noreferrer">`
      : `<a href="${href}">`;
  });
  h = h.replace(/<ul[^>]*>/g, '<ul>').replace(/<br\s*\/?>/g, '<br>');

  // médias
  for (const v of new Set(docs)) h = h.replaceAll(`@@DOC${v}@@`, (await upload(assets[v])).url);
  for (const m of [...h.matchAll(/@@IMG(\d+)(?:\|([^@]*))?@@/g)]) {
    // un lien qui enveloppe une image (m[2]) n'existe pas dans TipTap : le lien est abandonné, l'image est conservée
    const img = imgs[Number(m[1])];
    const file = await upload(assets[img.src]);
    const align = img.cls.includes('float-right') ? 'right' : img.cls.includes('float-left') ? 'left' : 'center';
    const width = align === 'center' ? '' : ' width="240"';
    h = h.replace(m[0], `<img src="${file.url}" alt="${esc(img.alt)}" data-align="${align}" data-asset-id="${file.id}"${width}>`);
  }

  h = h.replace(/&(?!(amp|lt|gt|nbsp|quot|#\d+);)/g, '&amp;');
  h = h.replace(/(\d h?) > /g, '$1 &gt; ').replace(/(\d+h) > /g, '$1 &gt; ');
  h = h.replace(/(<a\b[^>]*>)\s+/g, '$1').replace(/\s+<\/a>/g, '</a>');
  h = h.replace(/\s+/g, ' ').replace(/> </g, '>\n<').trim();
  // contrôle : plus aucun reste de Svelte / Tailwind
  const at = h.search(/\{|class=|<Icon|@@|<span/);
  if (at >= 0) throw new Error(`Reste non converti : ${h.slice(Math.max(0, at - 80), at + 120)}`);
  return h;
}

// --- date d'ajout dans l'historique Git
function gitDate(key) {
  const out = execFileSync('git', ['log', `-S${key}`, '--reverse', '--format=%aI'], { cwd: ROOT, encoding: 'utf8' }).split('\n')[0];
  if (!out) throw new Error(`Aucun commit ne contient « ${key} »`);
  return out;
}

for (const e of events) {
  e.htmlPropre = await convert(e.html);
  e.contenu = toDoc(e.htmlPropre);
  e.date = gitDate(e.gitKey);
}

if (DRY) {
  for (const e of events) console.log(`\n=== ${e.title}  [créé le ${e.date}]  (${JSON.parse(e.contenu).content.length} blocs)\n${e.htmlPropre}\n`);
  console.log(`\n${events.length} événements, ${uploaded.size} fichiers médias.`);
  process.exit(0);
}

// --- envoi vers Strapi
const api = (p, opts = {}) =>
  http(`${STRAPI}/api${p}`, { ...opts, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' } });

if (RESET) {
  const list = await (await api('/evenements?pagination[pageSize]=100&status=published')).json();
  for (const d of list.data) await api(`/evenements/${d.documentId}`, { method: 'DELETE' });
  console.log(`${list.data.length} événements supprimés`);
}

const sql = [];
// du plus ancien au plus récent : l'ordre d'insertion suit déjà l'ordre chronologique
for (const e of [...events].sort((a, b) => a.date.localeCompare(b.date))) {
  const res = await api('/evenements?status=published', { method: 'POST', body: JSON.stringify({ data: { titre: e.title, contenu: e.contenu } }) });
  if (!res.ok) throw new Error(`Création « ${e.title} » : ${res.status} ${await res.text()}`);
  const { data } = await res.json();
  console.log(`OK ${data.documentId}  ${e.date}  ${e.title}`);
  const ts = `('${e.date}'::timestamptz AT TIME ZONE 'UTC')`; // Strapi stocke les dates en UTC
  sql.push(`UPDATE evenements SET created_at=${ts}, updated_at=${ts}, published_at=CASE WHEN published_at IS NULL THEN NULL ELSE ${ts} END WHERE document_id='${data.documentId}';`);
}

if (APPLY_DATES) {
  execFileSync('docker', ['compose', '-f', path.join(ROOT, 'cms/compose.yaml'), 'exec', '-T', 'db', 'psql', '-U', 'strapi', '-d', 'strapi', '-v', 'ON_ERROR_STOP=1'], {
    input: sql.join('\n'),
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  console.log('Dates de création appliquées.');
} else {
  console.log('\nSQL des dates (à appliquer avec --apply-dates) :\n' + sql.join('\n'));
}
