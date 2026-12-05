// Migration des ardoises de la balade sonore (src/routes/(app)/data.ts) vers Strapi.
//
// Usage (depuis scripts/migration, après `npm install`, Node 24 : exécute directement le TypeScript) :
//   node ardoises.mjs --dry
//   STRAPI_TOKEN=... node ardoises.mjs --reset --apply-dates
//
// Les coordonnées GPS de data.ts ne sont pas migrées (le site ne les utilise pas). Le fichier audio de l'ardoise n
// est static/audio/n.mp3.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, DRY, RESET, APPLY_DATES, api, upload, uploadedCount, toDoc, gitTextDate, gitFileDate, sqlDates, applySql, resetCollection } from './lib.mjs';

const DATA = 'src/routes/(app)/data.ts';
const { ardoises } = await import(pathToFileURL(path.join(ROOT, DATA)).href);

const fixAmp = (s) => s.replace(/&(?!(amp|lt|gt|nbsp|quot|#\d+);)/g, '&amp;');
// Chaque chaîne de data.ts est un paragraphe ; elle peut contenir <i>, <strong> et <a>.
const paragraphs = (list) =>
  list
    .map((t) => {
      const h = fixAmp(t).replace(/<a\s+([^>]*)>/g, (_, raw) => {
        const href = raw.match(/href="([^"]*)"/)?.[1];
        if (!href) throw new Error(`Lien sans href : ${raw}`);
        return /^https?:/.test(href) ? `<a href="${href}" target="_blank" rel="noopener noreferrer">` : `<a href="${href}">`;
      });
      if (/\{|class=|<span|<div/.test(h)) throw new Error(`Balisage inattendu : ${h.slice(0, 160)}`);
      return `<p>${h}</p>`;
    })
    .join('\n');

const fallback = gitFileDate(DATA);
const items = [];
for (const a of ardoises) {
  let date;
  try {
    date = gitTextDate(a.texteArdoise[0].slice(0, 40));
  } catch {
    date = fallback;
  }
  const audio = await upload(`static/audio/${a.numero}.mp3`);
  items.push({
    numero: Number(a.numero),
    titre: a.titre,
    texteArdoise: toDoc(paragraphs(a.texteArdoise)),
    transcription: toDoc(paragraphs(a.texteAudio)),
    audio,
    date,
    nbArdoise: a.texteArdoise.length,
    nbAudio: a.texteAudio.length,
  });
}

if (DRY) {
  for (const i of items) console.log(`ardoise ${i.numero} — ${i.titre}  [créée le ${i.date}]  ${i.nbArdoise} §, transcription ${i.nbAudio} §  audio: ${i.audio.url}`);
  console.log(`\n${items.length} ardoises, ${uploadedCount()} fichiers audio.`);
  process.exit(0);
}

if (RESET) await resetCollection('ardoises');

const sql = [];
for (const i of items) {
  const data = { numero: i.numero, titre: i.titre, texteArdoise: i.texteArdoise, transcription: i.transcription, audio: i.audio.id };
  const res = await api('/ardoises?status=published', { method: 'POST', body: JSON.stringify({ data }) });
  if (!res.ok) throw new Error(`Création de l'ardoise ${i.numero} : ${res.status} ${await res.text()}`);
  const { data: created } = await res.json();
  console.log(`OK ${created.documentId}  ${i.date}  ardoise ${i.numero} — ${i.titre}`);
  sql.push(sqlDates('ardoises', created.documentId, i.date));
}

if (APPLY_DATES) {
  applySql(sql);
  console.log('Dates de création appliquées.');
} else {
  console.log('\nSQL des dates (à appliquer avec --apply-dates) :\n' + sql.join('\n'));
}
