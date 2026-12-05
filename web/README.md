# Site public (Nuxt)

Site de l'association, en Nuxt 4 (Vue 3, Composition API) avec Tailwind 3. Il lit son contenu dans Strapi (dossier `../cms`) :
événements, pages de texte et ardoises de la balade sonore. La navigation, le pied de page et la page d'itinéraire de la
balade sonore sont du code.

## Fonctionnement

- `server/api/*` : routes serveur qui interrogent Strapi avec un **jeton en lecture seule** (jamais envoyé au navigateur),
  convertissent le contenu TipTap (JSON) en HTML et le mettent en cache une minute. Si Strapi est indisponible, la dernière
  version en cache reste servie pour les pages déjà consultées (cache en mémoire, perdu au redémarrage).
- `server/routes/uploads/*` : les médias restent chez Strapi mais sont servis sous le domaine du site.
- `app/pages/[...slug].vue` : pages de texte. Les adresses historiques sont conservées (la plupart à la racine ; deux sous `/bibliographie/` et `/conferences/`).
- `app/assets/css/contenu.scss` : mise en forme du contenu saisi dans Strapi (titres, images alignées, citations…).

## Développer

Prérequis : Node.js 22.22 ou plus récent (24 recommandé), un Strapi qui tourne (voir `../cms`).

```bash
cp .env.example .env      # puis renseigner NUXT_STRAPI_TOKEN (jeton API Strapi en lecture seule)
npm install
npm run dev               # http://localhost:3000
```

Pour tester la version de production :

```bash
npm run build
set -a; . ./.env; set +a; node .output/server/index.mjs
```

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `NUXT_STRAPI_URL` | Adresse de Strapi vue du serveur Nuxt (ex. `http://127.0.0.1:1337`) |
| `NUXT_STRAPI_TOKEN` | Jeton d'API Strapi en lecture seule |
