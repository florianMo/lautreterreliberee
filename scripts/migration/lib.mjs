// Fonctions communes aux scripts de migration (pages, ardoises).
// (evenements.mjs, écrit en premier, contient sa propre copie de ces fonctions.)

import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { generateJSON } from '@tiptap/html/server';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const STRAPI = process.env.STRAPI_URL ?? 'http://127.0.0.1:1337';
export const TOKEN = process.env.STRAPI_TOKEN;
export const DRY = process.argv.includes('--dry');
export const RESET = process.argv.includes('--reset');
export const APPLY_DATES = process.argv.includes('--apply-dates');

if (!DRY && !TOKEN) throw new Error('STRAPI_TOKEN est requis (ou utiliser --dry)');

// Strapi ferme les connexions inactives après quelques secondes : on retente si la connexion réutilisée a été coupée.
export async function http(url, opts) {
  for (let essai = 1; ; essai++) {
    try {
      return await fetch(url, opts);
    } catch (e) {
      if (essai >= 3) throw e;
    }
  }
}

export const api = (p, opts = {}) =>
  http(`${STRAPI}/api${p}`, { ...opts, headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' } });

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf', mp3: 'audio/mpeg' };

// --- médias : envoi dans la médiathèque Strapi (un seul envoi par fichier, réutilisé s'il existe déjà)
const uploaded = new Map();
export const uploadedCount = () => uploaded.size;
export async function upload(relPath) {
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
export const toDoc = (html) => JSON.stringify(generateJSON(html, EXTENSIONS));

export const strip = (s) => s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
// Ancre d'un titre : identique à celle calculée par le site (web/server/utils/tiptap.ts)
export const slugify = (s) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[œŒ]/g, 'oe')
    .replace(/[æÆ]/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// --- date d'ajout d'un fichier dans l'historique Git (premier commit qui l'a ajouté)
export function gitFileDate(relPath) {
  const out = execFileSync('git', ['log', '--diff-filter=A', '--follow', '--format=%aI', '--', relPath], { cwd: ROOT, encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter(Boolean);
  if (!out.length) throw new Error(`Aucun commit n'a ajouté ${relPath}`);
  return out[out.length - 1];
}

// --- date d'ajout d'un texte dans l'historique Git (premier commit où il apparaît)
export function gitTextDate(key) {
  const out = execFileSync('git', ['log', `-S${key}`, '--reverse', '--format=%aI'], { cwd: ROOT, encoding: 'utf8' }).split('\n')[0];
  if (!out) throw new Error(`Aucun commit ne contient « ${key} »`);
  return out;
}

// Instruction SQL qui fixe les dates d'une entrée (Strapi stocke les dates en UTC)
export function sqlDates(table, documentId, date) {
  const ts = `('${date}'::timestamptz AT TIME ZONE 'UTC')`;
  return `UPDATE ${table} SET created_at=${ts}, updated_at=${ts}, published_at=CASE WHEN published_at IS NULL THEN NULL ELSE ${ts} END WHERE document_id='${documentId}';`;
}

export function applySql(sql) {
  execFileSync('docker', ['compose', '-f', path.join(ROOT, 'cms/compose.yaml'), 'exec', '-T', 'db', 'psql', '-U', 'strapi', '-d', 'strapi', '-v', 'ON_ERROR_STOP=1'], {
    input: sql.join('\n'),
    stdio: ['pipe', 'inherit', 'inherit'],
  });
}

// Supprime toutes les entrées publiées d'une collection (pour pouvoir relancer l'import)
export async function resetCollection(plural) {
  const list = await (await api(`/${plural}?pagination[pageSize]=200&status=published`)).json();
  for (const d of list.data) await api(`/${plural}/${d.documentId}`, { method: 'DELETE' });
  console.log(`${list.data.length} ${plural} supprimés`);
}
