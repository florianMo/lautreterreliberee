# Déploiement

Le site tourne dans trois conteneurs Docker, décrits par `compose.yaml` : le site (Nuxt), Strapi et sa base Postgres. Seuls le site et Strapi sont publiés, et uniquement sur `127.0.0.1` : un reverse proxy HTTPS (Apache ou nginx) les expose sur Internet.

```
Internet ── Apache (HTTPS) ──┬─ lautreterreliberee.fr        → 127.0.0.1:3000  (site)
                             └─ admin.lautreterreliberee.fr  → 127.0.0.1:1337  (Strapi : administration)
```

Le site lit son contenu dans Strapi par le réseau interne de Docker, avec un jeton d'API **en lecture seule**. Les images, PDF et fichiers audio restent stockés par Strapi et sont servis sous le domaine du site (`/uploads/…`).

## Prérequis

- Docker avec le plugin Compose
- Un reverse proxy HTTPS (les exemples ci-dessous sont pour Apache avec Certbot)
- Deux noms DNS pointant vers le serveur : celui du site et celui de l'administration

## Installation

```bash
git clone https://github.com/florianMo/lautreterreliberee.git
cd lautreterreliberee
cp .env.example .env
```

Dans `.env`, remplace **toutes** les valeurs `changeme` par des secrets générés (`openssl rand -base64 32` ; `APP_KEYS` en demande quatre, séparés par des virgules), puis renseigne `PUBLIC_URL` avec l'adresse HTTPS de l'administration. Le fichier `.env` ne doit jamais être commité ; limite ses droits : `chmod 600 .env`.

Démarre la pile :

```bash
docker compose up -d --build
```

La première construction est longue sur une petite machine (compilation de l'interface d'administration de Strapi). Ensuite :

1. Configure le reverse proxy (section suivante) pour que l'administration soit joignable.
2. Ouvre l'administration et crée le compte administrateur.
3. Dans *Réglages → Jetons d'API*, crée un jeton de type **Lecture seule** (durée illimitée) et copie-le dans `.env`, à la ligne `STRAPI_READ_TOKEN=`.
4. Applique-le : `docker compose up -d`.

Vérification locale : `curl -I http://127.0.0.1:3000/` doit répondre `200` et `docker compose ps` doit indiquer `healthy` pour le site.

## Reverse proxy (exemple Apache)

Modules nécessaires : `proxy`, `proxy_http`, `ssl`, `rewrite`, `headers`.

Site public :

```apache
<VirtualHost *:443>
  ServerName example.org

  ProxyPreserveHost On
  RequestHeader set X-Forwarded-Proto "https"
  ProxyPass / http://127.0.0.1:3000/
  ProxyPassReverse / http://127.0.0.1:3000/

  # certificat HTTPS (par exemple Let's Encrypt avec certbot)
  SSLCertificateFile    /chemin/vers/fullchain.pem
  SSLCertificateKeyFile /chemin/vers/privkey.pem
</VirtualHost>
```

Administration de Strapi (le délai long permet l'envoi de fichiers audio volumineux) :

```apache
<VirtualHost *:80>
  ServerName admin.example.org

  ProxyPreserveHost On
  RequestHeader set X-Forwarded-Proto "https"
  ProxyTimeout 600
  ProxyPass / http://127.0.0.1:1337/
  ProxyPassReverse / http://127.0.0.1:1337/
</VirtualHost>
```

Active ce vhost, puis demande le certificat, qui crée le vhost HTTPS et la redirection :

```bash
sudo a2ensite admin_example_org
sudo apache2ctl configtest && sudo systemctl reload apache2
sudo certbot --apache -d admin.example.org --redirect
```

L'en-tête `X-Forwarded-Proto` est indispensable : sans lui, la connexion à l'administration échoue (cookies sécurisés).

## Mettre à jour le site

Le code passe par GitHub : travaille sur une branche, ouvre une pull request vers `main`, fusionne-la, puis sur le serveur :

```bash
cd <dossier du dépôt>
git pull --ff-only
docker compose up -d --build
```

- `--ff-only` refuse la mise à jour si l'historique local a divergé de GitHub. Ne modifie pas les fichiers à la main sur le serveur.
- Compose ne reconstruit et ne relance que les services dont le code ou la configuration a changé. Une modification du site seul ne relance pas Strapi, et la coupure se limite à quelques secondes.
- Si tu modifies `.env`, Compose recrée aussi Strapi.

Vérification : `docker compose ps` (tout `Up`, base et site `healthy`) puis `curl -I https://<ton site>/`.

Pour libérer l'espace des anciennes images après plusieurs mises à jour : `docker image prune`.

> N'utilise pas `docker system prune` ni `docker volume prune` sur un serveur qui héberge d'autres conteneurs : ils suppriment aussi des données qui ne concernent pas ce site. Et n'utilise jamais `docker compose down -v` ici : l'option `-v` supprime la base de données et les médias.

## Envoi de courriels (mot de passe oublié, invitations)

Strapi envoie des courriels par un serveur SMTP, configuré uniquement par des variables de `.env` : aucun identifiant n'est dans le dépôt. Sans `SMTP_HOST`, Strapi n'envoie rien : l'écran « mot de passe oublié » ne fonctionne pas et l'invitation d'un éditeur affiche un lien à lui transmettre à la main.

Variables à ajouter dans `.env` (exemple pour Infomaniak) :

| Variable | Valeur |
|---|---|
| `SMTP_HOST` | `mail.infomaniak.com` |
| `SMTP_PORT` | `587` (STARTTLS, recommandé) ou `465` (SSL/TLS) |
| `SMTP_SECURE` | `false` avec le port 587, `true` avec le port 465 |
| `SMTP_USERNAME` | l'adresse mail **complète** de la boîte |
| `SMTP_PASSWORD` | le mot de passe de cette boîte |
| `EMAIL_FROM` | l'adresse d'expédition : celle de la boîte ou un de ses alias |
| `EMAIL_REPLY_TO` | facultatif : adresse qui reçoit les réponses |

Édite le fichier **sur le serveur** (le mot de passe ne doit pas passer par Git ni par une messagerie), puis recrée Strapi pour qu'il relise `.env` :

```bash
cd /srv/atl
nano .env                    # ajouter les variables ci-dessus, enregistrer
docker compose up -d         # recrée Strapi avec la nouvelle configuration
```

Pour vérifier, sur l'écran de connexion de l'administration, utilise « Forgot your password? » avec ton adresse : tu dois recevoir le message. Si rien n'arrive, regarde `docker compose logs --tail 50 cms` : une erreur d'authentification (535) indique un mauvais identifiant ou mot de passe ; une erreur de connexion indique un mauvais serveur ou port.

L'adresse d'expédition doit être autorisée par le fournisseur à envoyer pour le domaine, sinon les messages risquent d'arriver en courrier indésirable.

## Le contenu et le cache

Le site garde en cache le contenu pendant une minute. Une modification publiée dans l'administration apparaît donc au plus une minute plus tard. Si Strapi est indisponible, le site continue de servir la dernière version en cache des pages **déjà consultées** (jusqu'à 24 heures) ; une page jamais consultée depuis le démarrage du site répond alors « Contenu momentanément indisponible » (erreur 502). Ce cache est en mémoire : il est perdu quand le conteneur du site redémarre.

## Sauvegarde

Ce qu'il faut sauvegarder : la base Postgres, le volume des médias (`uploads`) et le fichier `.env`.

Sur le serveur de l'association, une tâche nocturne (`/etc/cron.d/sauvegarde-serveur`, 3 h 15) lance `/usr/local/sbin/sauvegarde-serveur.sh`. Ce script, qui n'est pas dans ce dépôt, sauvegarde avec [restic](https://restic.net) tout ce que le serveur héberge : Nextcloud, le blog, la page statique, la configuration Apache et ce site (dump de la base `strapi.sql.gz`, volume des médias, `/srv/atl` avec son `.env`). Les données sont chiffrées avant l'envoi et déposées dans le dossier `Sauvegardes-serveur/restic` de kDrive, via `rclone`. On garde 7 sauvegardes quotidiennes, 5 hebdomadaires et 12 mensuelles. Le journal est dans `/var/log/sauvegarde-serveur.log`.

Pour regarder les sauvegardes disponibles :

```bash
sudo restic -r rclone:kdrive:Sauvegardes-serveur/restic --password-file /root/.restic-password snapshots
```

> Le fichier `.env` est dans la sauvegarde, mais celle-ci est chiffrée avec le mot de passe de `/root/.restic-password`, qui n'est sauvegardé nulle part ailleurs. **Garde ce mot de passe dans un gestionnaire de mots de passe, hors du serveur** : sans lui, la sauvegarde est illisible. Sans `.env`, il faut régénérer tous les secrets, recréer le jeton du site, et les éditeurs doivent se reconnecter.

## Restaurer une sauvegarde

Pour restaurer sur une pile vide (nouveau serveur par exemple), après `docker compose up -d --build`. D'abord, sortir de restic la base et les médias de la dernière sauvegarde :

```bash
RESTAURATION=$(mktemp -d)
sudo restic -r rclone:kdrive:Sauvegardes-serveur/restic --password-file /root/.restic-password \
  restore latest --target "$RESTAURATION" \
  --include /var/backups/serveur/strapi.sql.gz \
  --include /var/lib/docker/volumes/atl_uploads/_data
```

Puis les remettre dans la pile :

```bash
docker compose stop cms

# Base de données
sudo gunzip -c "$RESTAURATION/var/backups/serveur/strapi.sql.gz" \
  | docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -q'

# Médias
docker compose up -d cms
sudo tar -C "$RESTAURATION/var/lib/docker/volumes/atl_uploads/_data" -cf - . \
  | docker compose exec -T -u root cms sh -c \
    'tar -C /opt/app/public/uploads -xf - && chown -R node:node /opt/app/public/uploads'

sudo rm -rf "$RESTAURATION"
```

Le `.env` se restaure de la même façon (`--include /srv/atl/.env`). Si les secrets de `.env` sont différents de ceux de la pile d'origine, les jetons d'API enregistrés dans la sauvegarde ne sont plus valides : supprime-les puis recrée le jeton en lecture seule du site (étape 3 de l'installation) :

```bash
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -c "DELETE FROM strapi_api_token_permissions_token_lnk; DELETE FROM strapi_api_tokens;"'
```

## Retour arrière

Pour revenir à une version précédente du code :

```bash
git log --oneline -5                  # repérer le commit à restaurer
git checkout <commit>
docker compose up -d --build
```

Puis, pour revenir à la dernière version : `git switch main && git pull --ff-only && docker compose up -d --build`. Le contenu (base et médias) n'est pas concerné par un retour arrière du code.

## Dépannage

```bash
docker compose ps                     # état et santé des conteneurs
docker compose logs -f web            # journal du site
docker compose logs -f cms            # journal de Strapi
docker compose restart web            # redémarrer sans reconstruire
```

- **Le site répond « 502 » ou « Contenu momentanément indisponible »** : Strapi est arrêté ou le jeton est invalide. Vérifie `docker compose ps` et la ligne `STRAPI_READ_TOKEN` de `.env`.
- **Impossible de se connecter à l'administration** : vérifie `PUBLIC_URL` dans `.env` et l'en-tête `X-Forwarded-Proto` du reverse proxy.
- **Une modification n'apparaît pas sur le site** : elle n'est pas publiée (bouton *Publish*), ou le cache d'une minute n'a pas expiré.
