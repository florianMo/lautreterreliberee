// Migration des pages de texte (Svelte) vers Strapi : association, rucher école, bibliographie, mentions légales…
//
// Usage (depuis scripts/migration, après `npm install`) :
//   node pages.mjs --dry                              # affiche le HTML intermédiaire de chaque page, n'envoie rien
//   STRAPI_TOKEN=... node pages.mjs --reset --apply-dates
//
// Variables : STRAPI_URL (défaut http://127.0.0.1:1337), STRAPI_TOKEN (jeton API « full access »).

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  ROOT, DRY, RESET, APPLY_DATES, api, upload, uploadedCount, toDoc, strip, slugify, gitFileDate, sqlDates, applySql, resetCollection,
} from './lib.mjs';

const ROUTES = 'src/routes/(app)';

// slug (adresse dans Strapi) -> fichier source. Les adresses publiques actuelles sont conservées par le futur front.
const PAGES = [
  { slug: 'association', file: 'association/+page.svelte' },
  { slug: 'rucher-ecole-de-luynes', file: 'rucher-ecole-de-luynes/+page.svelte' },
  { slug: 'bibliographie', file: 'bibliographie/+page.svelte' },
  { slug: 'voyages-en-utopies-lecture-critique', file: 'bibliographie/voyages-en-utopies-lecture-critique/+page.svelte' },
  { slug: 'guillaume-davranche-la-greve-des-metallos-et-la-revolution', file: 'conferences/guillaume-davranche-la-greve-des-metallos-et-la-revolution/+page.svelte' },
  { slug: 'dispositions-generales-terre-liberee', file: 'dispositions-generales-terre-liberee/+page.svelte' },
  { slug: 'recettes-vegetaliennes', file: 'recettes-vegetaliennes/+page.svelte' },
  { slug: 'mentions-legales', file: 'mentions-legales/+page.svelte' },
];

const ONLY = process.argv.find((a) => a.startsWith('--only='))?.slice(7);

const fixAmp = (s) => s.replace(/&(?!(amp|lt|gt|nbsp|quot|#\d+);)/g, '&amp;');
const attrEsc = (s) => fixAmp(s).replace(/"/g, '&quot;');
const parseAttrs = (s) => Object.fromEntries([...s.matchAll(/(\w+)=(?:"([^"]*)"|\{([^}]*)\})/g)].map((m) => [m[1], m[2] ?? m[3]]));
const sizeFromClass = (cls) => {
  const px = cls.match(/\bw-\[(\d+)px\]/)?.[1];
  if (px) return Number(px);
  const n = cls.match(/\bw-(\d+)\b/)?.[1];
  return n ? Number(n) * 4 : null;
};

async function convertPage(src) {
  // --- imports (images, PDF) : variable -> fichier source
  const assets = {};
  for (const m of src.matchAll(/import\s+(\w+)\s+from\s+"#lib\/(images\/[^"]+)"/g)) assets[m[1]] = `src/lib/${m[2]}`;

  let h = src
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<svelte:head>[\s\S]*?<\/svelte:head>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  // --- titre de la page
  let title;
  h = h.replace(/<Title1\b[^>]*>([\s\S]*?)<\/Title1>|<h1\b[^>]*>([\s\S]*?)<\/h1>/, (_, a, b) => {
    title = strip(a ?? b);
    return '';
  });
  if (!title) throw new Error('Titre introuvable');

  const images = [];
  const addImage = (img) => (images.push(img), `@@IMG${images.length - 1}@@`);
  const staticPath = (p) => `static${p.startsWith('/') ? '' : '/'}${p}`;
  const resolveSrc = (a) => {
    const v = a.src ?? '';
    if (assets[v]) return assets[v];
    const lit = v.replace(/^'|'$/g, '');
    if (lit.startsWith('/')) return staticPath(lit);
    throw new Error(`Source d'image inconnue : ${v}`);
  };

  // --- ancres : les titres de l'éditeur n'ont pas d'identifiant ; le site en calcule un à partir du texte.
  // Les liens internes (#essentiel…) sont donc réécrits vers l'ancre calculée du titre qu'ils visent.
  const ancres = {};
  const vus = new Map();
  for (const m of h.matchAll(/<(h[2-4])\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
    // même calcul que le site (web/server/utils/tiptap.ts) : ancre du texte, suffixe -2, -3… en cas de doublon
    const base = slugify(strip(m[3])) || 'section';
    const n = (vus.get(base) ?? 0) + 1;
    vus.set(base, n);
    const id = m[2].match(/\bid="([^"]+)"/)?.[1];
    if (id) ancres[id] = n > 1 ? `${base}-${n}` : base;
  }

  // --- sommaire (colonne de liens) -> liste à puces
  h = h.replace(/<div class="menu-bibliographie">([\s\S]*?)<\/div>/g, (_, inner) =>
    `<ul>${[...inner.matchAll(/<a\b[\s\S]*?<\/a>/g)].map((a) => `<li><p>${a[0]}</p></li>`).join('')}</ul>`);
  // un lien seul dans un bloc (div) devient son propre paragraphe
  h = h.replace(/<div\b[^>]*>\s*(<a\b(?:(?!<\/a>)[\s\S])*<\/a>)\s*<\/div>/g, '<p>$1</p>');

  // --- références bibliographiques (composant Entry) -> éléments de liste
  h = h.replace(/<Entry\b([\s\S]*?)\/>/g, (_, raw) => {
    const a = parseAttrs(raw);
    const link = (url, text) => (url ? `<a href="${attrEsc(url)}">${fixAmp(text)}</a>` : fixAmp(text));
    let p = '';
    if (a.author) p += `${link(a.authorLink, a.author)}, `;
    p += `<em>${link(a.titleLink, a.title)}</em>`;
    if (a.edition) p += `, ${fixAmp(a.edition)}`;
    let li = `<li><p>${p}</p>`;
    if (a.extract) li += `<blockquote><p>${fixAmp(a.extract)}</p></blockquote>`;
    if (a.imageName) li += addImage({ file: staticPath(`/images/bibliographie/${a.imageName}`), alt: a.imageAlt ?? '', align: 'center' });
    return `${li}</li>`;
  });

  // --- notes de bas de page : renvoi [n] dans le texte, liste numérotée en fin de page
  h = h.replace(/<RefLink\b([^>]*)\/>/g, (_, raw) => ` [${parseAttrs(raw).number}]`);
  h = h.replace(/<RefNotice\b([\s\S]*?)\/>/g, (_, raw) => {
    const a = parseAttrs(raw);
    return `<li><p>${fixAmp(a.description)}${a.url ? ` : <a href="${attrEsc(a.url)}">${fixAmp(a.url)}</a>` : ''}</p></li>`;
  });

  // --- lecteur audio -> lien vers le fichier (le front pourra l'afficher comme lecteur)
  h = h.replace(/<audio\b[^>]*\bsrc=\{?['"]([^'"]+)['"]\}?[^>]*><\/audio>/g, (_, p) => `<p><a href="@@FILE:${staticPath(p)}@@">Écouter l'enregistrement audio</a></p>`);

  // --- figures avec légende, puis images
  const hq = [];
  let lastHq = null;
  h = h.replace(/<figure\b[^>]*>\s*<img\b([^>]*?)\/?>\s*(?:<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>)?\s*<\/figure>/g, (_, raw, cap) => {
    const a = parseAttrs(raw);
    const caption = cap ? strip(cap).replace(/\s*-\s*Haute qualité$/, '') : '';
    // lien « Haute qualité » de la légende : conservé sous forme de paragraphe sous l'image
    const hq = cap?.match(/href="\{(\w+)\}"|href=\{(\w+)\}/);
    const hqVar = hq?.[1] ?? hq?.[2];
    // cartes avec lien « Haute qualité » : empilées à 700 px, liens regroupés sous la dernière carte
    if (hqVar && assets[hqVar]) {
      hq.push({ caption, file: assets[hqVar] });
      lastHq = addImage({ file: resolveSrc(a), alt: a.alt ?? '', align: 'center', width: 700, caption });
      return lastHq;
    }
    return addImage({ file: resolveSrc(a), alt: a.alt ?? '', align: 'center', caption });
  });
  h = h.replace(/<img\b([^>]*?)\/?>/g, (_, raw) => {
    const a = parseAttrs(raw);
    const cls = a.class ?? '';
    const align = /\bfloat-right\b/.test(cls) ? 'right' : /\bfloat-left\b/.test(cls) ? 'left' : 'center';
    return addImage({ file: resolveSrc(a), alt: a.alt ?? '', align, width: align === 'center' ? null : sizeFromClass(cls) });
  });
  if (lastHq) {
    const liens = hq.map((x) => `<a href="@@FILE:${x.file}@@">${x.caption.toLowerCase()}</a>`).join(', ');
    h = h.replace(lastHq, `${lastHq}<p>Versions haute qualité : ${liens}.</p>`);
  }
  h = h.replace(/<a\b[^>]*>\s*(@@IMG\d+@@)\s*<\/a>/g, '$1'); // TipTap ne gère pas un lien autour d'une image
  h = h.replace(/(<p\b[^>]*>)\s*(@@IMG\d+@@)/g, '$2$1'); // image sortie du paragraphe

  // --- composants de titres et de paragraphes
  h = h.replace(/<Title2\b[^>]*>([\s\S]*?)<\/Title2>/g, (_, t) => `<h2>${t.trim()}</h2>`);
  h = h.replace(/<Paragraph\b[^>]*>([\s\S]*?)<\/Paragraph>/g, (_, t) => `<p>${t.trim()}</p>`);

  // --- titres HTML
  h = h.replace(/<(h[2-4])\b[^>]*>([\s\S]*?)<\/\1>/g, (_, tag, t) => `<${tag === 'h2' ? 'h2' : 'h3'}>${t.trim()}</${tag === 'h2' ? 'h2' : 'h3'}>`);

  // --- paragraphes, listes, mise en forme
  h = h.replace(/<p class="([^"]*)">([\s\S]*?)<\/p>/g, (_, cls, inner) => {
    let t = inner.trim();
    if (/\bitalic\b/.test(cls)) t = `<em>${t}</em>`;
    if (/\bfont-bold\b/.test(cls)) t = `<strong>${t}</strong>`;
    return `<p>${t}</p>`;
  });
  h = h.replace(/<span class="[^"]*\bfont-bold\b[^"]*">([\s\S]*?)<\/span>/g, '<strong>$1</strong>');
  h = h.replace(/<span\b[^>]*>([\s\S]*?)<\/span>/g, '$1');
  h = h.replace(/<\/?div\b[^>]*>/g, '').replace(/<hr\b[^>]*>/g, ''); // séparateurs non gérés par l'éditeur
  h = h.replace(/<(ul|ol|li)\b[^>]*>/g, '<$1>').replace(/<br\s*\/?>/g, '<br>');

  // --- liens
  h = h.replace(/<a\s+([^>]*)>/g, (_, raw) => {
    let href = raw.match(/href="([^"{][^"]*)"/)?.[1];
    const v = raw.match(/href="\{(\w+)\}"|href=\{(\w+)\}/);
    const varName = v?.[1] ?? v?.[2];
    if (varName) {
      if (!assets[varName]) throw new Error(`Variable de lien inconnue : ${varName}`);
      href = `@@FILE:${assets[varName]}@@`;
    }
    if (!href) throw new Error(`Lien sans href : ${raw}`);
    if (href.startsWith('#')) {
      if (!ancres[href.slice(1)]) throw new Error(`Ancre inconnue : ${href}`);
      return `<a href="#${ancres[href.slice(1)]}">`;
    }
    if (!/^(https?:|tel:|mailto:|\/|@@)/.test(href)) href = `/${href}`;
    href = fixAmp(href);
    return /^https?:/.test(href) || href.startsWith('@@') ? `<a href="${href}" target="_blank" rel="noopener noreferrer">` : `<a href="${href}">`;
  });

  // --- médias : envoi dans la médiathèque puis remplacement des repères
  for (const m of new Set([...h.matchAll(/@@FILE:([^@]+)@@/g)].map((x) => x[1]))) h = h.replaceAll(`@@FILE:${m}@@`, (await upload(m)).url);
  for (const [i, img] of images.entries()) {
    const file = await upload(img.file);
    const tag =
      `<img src="${file.url}" alt="${attrEsc(img.alt)}" data-align="${img.align}" data-asset-id="${file.id}"` +
      `${img.width ? ` width="${img.width}"` : ''}${img.caption ? ` caption="${attrEsc(img.caption)}"` : ''}>`;
    h = h.replace(`@@IMG${i}@@`, tag);
  }

  h = fixAmp(h);
  h = h.replace(/(\d h?) > /g, '$1 &gt; ').replace(/(\d+h) > /g, '$1 &gt; ');
  h = h.replace(/(<a\b[^>]*>)\s+/g, '$1').replace(/\s+<\/a>/g, '</a>');
  h = h.replace(/\s+/g, ' ').replace(/> </g, '>\n<').trim();

  const at = h.search(/\{|class=|<Icon|@@|<span|<Paragraph|<Title|<Ref|<Entry|<figure|<div|<audio/);
  if (at >= 0) throw new Error(`Reste non converti : ${h.slice(Math.max(0, at - 100), at + 140)}`);
  return { title, html: h };
}

// --- conversion de chaque page
const pages = [];
for (const p of PAGES.filter((x) => !ONLY || x.slug === ONLY)) {
  const rel = `${ROUTES}/${p.file}`;
  const { title, html } = await convertPage(await readFile(path.join(ROOT, rel), 'utf8'));
  pages.push({ ...p, title, html, contenu: toDoc(html), date: gitFileDate(rel) });
}

if (DRY) {
  for (const p of pages) {
    const doc = JSON.parse(p.contenu);
    const types = {};
    const count = (n) => (n.content ?? []).forEach((c) => ((types[c.type] = (types[c.type] ?? 0) + 1), count(c)));
    count(doc);
    console.log(`\n=== ${p.slug} — « ${p.title} »  [créé le ${p.date}]\n${JSON.stringify(types)}\n${p.html.slice(0, Number(process.env.APERCU ?? 700))}\n…`);
  }
  console.log(`\n${pages.length} pages, ${uploadedCount()} fichiers médias.`);
  process.exit(0);
}

// --- envoi vers Strapi
if (RESET) await resetCollection('pages');

const sql = [];
for (const p of pages) {
  const res = await api('/pages?status=published', { method: 'POST', body: JSON.stringify({ data: { titre: p.title, slug: p.slug, contenu: p.contenu } }) });
  if (!res.ok) throw new Error(`Création « ${p.slug} » : ${res.status} ${await res.text()}`);
  const { data } = await res.json();
  console.log(`OK ${data.documentId}  ${p.date}  ${p.slug}`);
  sql.push(sqlDates('pages', data.documentId, p.date));
}

if (APPLY_DATES) {
  applySql(sql);
  console.log('Dates de création appliquées.');
} else {
  console.log('\nSQL des dates (à appliquer avec --apply-dates) :\n' + sql.join('\n'));
}
