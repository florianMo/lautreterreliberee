# L'autre Terre Libérée

Site de l'association « L'autre terre libérée » (Luynes) : programme des événements, balade sonore à la rencontre de Louis Rimbault, rucher école, bibliographie.

Le site se compose de trois services, lancés ensemble avec Docker Compose :

| Dossier | Rôle |
|---|---|
| [`web/`](web/README.md) | Site public : Nuxt 4 (Vue 3, Composition API) et Tailwind. Il lit son contenu dans Strapi. |
| [`cms/`](cms/README.md) | Strapi 5 : interface d'administration où l'association saisit les événements, les pages et les ardoises de la balade sonore. |
| base de données | Postgres 16, utilisée par Strapi. |

La navigation, le pied de page et la page d'itinéraire de la balade sonore sont du code (`web/`). Tout le reste du contenu se modifie dans l'administration, sans toucher au code.

## Développer en local

Prérequis : Docker avec Compose, Node.js 22.22 ou plus récent (24 recommandé).

```bash
# 1. Strapi et sa base (admin sur http://localhost:1337/admin)
cd cms
docker compose up -d --build

# 2. Le site (http://localhost:3000)
cd ../web
cp .env.example .env     # puis renseigner NUXT_STRAPI_TOKEN (jeton d'API Strapi en lecture seule)
npm install
npm run dev
```

Au premier démarrage de Strapi, l'interface demande de créer le compte administrateur. Le jeton en lecture seule se crée dans *Réglages → Jetons d'API*.

## Pour les éditeurs

Le contenu se modifie dans l'administration, sans toucher au code : voir le [mode d'emploi](docs/guide-editeur.md) (connexion, événements, images, publication).

## Déployer

Voir [DEPLOY.md](DEPLOY.md) : installation sur un serveur, reverse proxy HTTPS, mises à jour et retour arrière.

## Sauvegarde

Le contenu (textes, images, audio) est dans la base de données et dans le dossier des médias de Strapi, **pas dans Git** : il faut les sauvegarder. La sauvegarde se fait sur le serveur, chaque nuit, avec le reste de ce qu'il héberge ; elle est décrite dans [DEPLOY.md](DEPLOY.md#sauvegarde), avec la restauration.
