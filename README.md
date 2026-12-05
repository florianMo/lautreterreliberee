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

## Sauvegarde quotidienne

Le contenu (textes, images, audio) est dans la base de données et dans le dossier des médias de Strapi, **pas dans Git** : il faut les sauvegarder. Le script `scripts/backup.sh` crée une copie compressée de la base et des médias, et ne garde que les plus récentes (14 par défaut).

Pour la programmer chaque nuit à 3 h 30, sur le serveur, depuis le dossier du dépôt (celui qui contient `compose.yaml`) :

```bash
mkdir -p "$HOME/sauvegardes-lautreterreliberee"
( crontab -l 2>/dev/null; echo "30 3 * * * cd $(pwd) && sh scripts/backup.sh $HOME/sauvegardes-lautreterreliberee 14 >> $HOME/sauvegardes-lautreterreliberee/sauvegarde.log 2>&1" ) | crontab -
```

Vérifier que la tâche est bien enregistrée (une seule ligne `backup.sh`) :

```bash
crontab -l
```

Pour lancer une sauvegarde tout de suite, à la main :

```bash
sh scripts/backup.sh "$HOME/sauvegardes-lautreterreliberee" 14
```

Les sauvegardes restent sur la machine qui héberge le site : pense à en copier régulièrement ailleurs (autre machine, disque externe), pour qu'une panne du disque ne les emporte pas avec le site. La restauration est décrite dans [DEPLOY.md](DEPLOY.md#restaurer-une-sauvegarde).
