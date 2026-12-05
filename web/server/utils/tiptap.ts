import { generateHTML } from '@tiptap/html/server'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'

// Même schéma que celui du plugin d'édition de Strapi (attributs supplémentaires des images),
// avec un rendu en <figure> : l'alignement est géré par le CSS (.image-left / .image-right / .image-center).
const StrapiImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      'data-align': { default: null, rendered: false },
      'data-asset-id': { default: null, rendered: false },
      caption: { default: null, rendered: false },
    }
  },
  renderHTML({ node }) {
    const { src, alt, title, width, height, caption } = node.attrs
    const align = node.attrs['data-align'] || 'center'
    const img: any[] = [
      'img',
      { src, alt: alt ?? '', ...(title ? { title } : {}), ...(width ? { width } : {}), ...(height ? { height } : {}), loading: 'lazy', decoding: 'async' },
    ]
    return ['figure', { class: `image image-${align}` }, img, ...(caption ? [['figcaption', {}, caption]] : [])]
  },
})

const EXTENSIONS = [StarterKit.configure({ heading: { levels: [2, 3] } }), StrapiImage]

// Ancre d'un titre : identique à celle calculée par la migration (scripts/migration/lib.mjs)
const slugify = (s: string) =>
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

function parse(contenu: unknown) {
  if (!contenu) return null
  try {
    return typeof contenu === 'string' ? JSON.parse(contenu) : contenu
  } catch {
    return null
  }
}

/** Convertit le contenu JSON TipTap stocké par Strapi en HTML. */
export function docToHtml(contenu: unknown): string {
  const doc = parse(contenu)
  if (!doc) return ''
  let html = generateHTML(doc, EXTENSIONS)
  // Liens internes (adresses du site, ancres) : pas d'ouverture dans un nouvel onglet ; liens externes : sans « nofollow »
  html = html.replace(/<a\b([^>]*)>/g, (_, attrs: string) => {
    const href = attrs.match(/href="([^"]*)"/)?.[1] ?? ''
    if (href.startsWith('/') || href.startsWith('#')) return `<a href="${href}">`
    return `<a${attrs.replace(/\s+rel="[^"]*"/, ' rel="noopener noreferrer"')}>`
  })
  // Plusieurs images redimensionnées (largeur fixée dans l'éditeur) placées à la suite s'affichent en grille (2 colonnes).
  // Les images laissées à leur taille d'origine restent empilées. Même règle dans l'éditeur (cms/config/plugins.ts).
  const figureCalibree = '<figure class="image image-center"><img [^>]*?width="\\d+"[^>]*?>(?:<figcaption>[^<]*</figcaption>)?</figure>'
  html = html.replace(new RegExp(`(?:${figureCalibree}){2,}`, 'g'), (groupe) => `<div class="images-grille">${groupe}</div>`)
  // Ancres sur les titres (sommaire, liens internes), sans doublon
  const vus = new Map<string, number>()
  html = html.replace(/<(h[23])>([\s\S]*?)<\/\1>/g, (_, tag: string, inner: string) => {
    const base = slugify(inner.replace(/<[^>]+>/g, '')) || 'section'
    const n = (vus.get(base) ?? 0) + 1
    vus.set(base, n)
    return `<${tag} id="${n > 1 ? `${base}-${n}` : base}">${inner}</${tag}>`
  })
  // Un paragraphe qui ne contient qu'un lien vers un MP3 devient un lecteur audio
  html = html.replace(
    /<p><a href="([^"]+\.mp3)"[^>]*>[^<]*<\/a><\/p>/g,
    (_, src: string) => `<audio controls preload="none" src="${src}" class="w-full mb-6"></audio>`,
  )
  return html
}

/** Début du texte (pour la meta description). */
export function extrait(contenu: unknown, max = 160): string {
  const doc = parse(contenu)
  const texte = (n: any): string => (n.text ?? '') + (n.content ? n.content.map(texte).join('') : '')
  const para = (doc?.content ?? []).find((n: any) => n.type === 'paragraph' && texte(n).trim().length > 40)
  const t = para ? texte(para).replace(/\s+/g, ' ').trim() : ''
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}
