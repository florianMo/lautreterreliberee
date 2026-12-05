# Déploiement

Le site est une application SvelteKit construite avec `@sveltejs/adapter-node`, empaquetée dans une image Docker. Le `Dockerfile` construit l'application (`npm run build`) puis ne conserve dans l'image finale que le dossier `build/` et les dépendances d'exécution. En production, un reverse proxy HTTPS (Apache ou nginx) se place devant le conteneur.

> Ce dépôt est public : n'y consigne ni identifiants, ni adresses ou noms de machines, ni détails d'infrastructure. Garde ces informations dans un endroit privé.

## Prérequis

- Docker avec le plugin Compose
- Un reverse proxy HTTPS

## Configuration

| Variable | Rôle | Valeur par défaut |
|---|---|---|
| `WEB_PORT` | Port local sur lequel le conteneur est publié | `3000` |

Le conteneur n'est publié que sur `127.0.0.1` : seul le reverse proxy, installé sur la même machine, peut l'atteindre. Il écoute en interne sur le port `3000` (`HOST=0.0.0.0`, `PORT=3000`, `NODE_ENV=production` sont définis dans l'image).

Le site n'a pas de formulaire ni de secret : aucun fichier `.env` n'est nécessaire.

## Installer et lancer

Sur le serveur, clone le dépôt dans un dossier dédié, puis construis et lance le conteneur :

```bash
git clone https://github.com/florianMo/lautreterreliberee.git <dossier>
cd <dossier>
docker compose up -d --build
```

Le dépôt est public : le clone ne demande aucun identifiant. L'utilisateur qui lance ces commandes doit pouvoir utiliser Docker (appartenir au groupe `docker`) et être propriétaire du dossier.

Le conteneur redémarre automatiquement (`restart: unless-stopped`) tant que Docker est lancé au démarrage de la machine.

Vérification locale : `curl -I http://127.0.0.1:3000/` doit répondre `200`, et `docker compose ps` doit indiquer `healthy`.

## Reverse proxy (exemple Apache)

Modules nécessaires : `proxy`, `proxy_http`, `ssl`, `rewrite`, `headers`.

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

Ajoute un vhost sur le port 80 qui redirige vers HTTPS. Active le vhost HTTPS seulement après l'obtention du certificat.

## Publier une modification

Le déploiement se fait en deux temps : le code passe par GitHub, puis le serveur le récupère.

1. **Sur ta machine** : travaille sur une branche, vérifie avec `npm run check` et `npm run build`, puis ouvre une pull request vers `main` et fusionne-la.
2. **Sur le serveur** : mets à jour le site avec la commande ci-dessous.

## Mettre à jour le site

Sur le serveur, depuis le dossier du dépôt :

```bash
git pull --ff-only
docker compose up -d --build
```

Ou en une seule ligne :

```bash
cd <dossier> && git pull --ff-only && docker compose up -d --build
```

- `git pull --ff-only` refuse la mise à jour si l'historique local a divergé de GitHub, au lieu de créer un commit de fusion. Si elle échoue, ne modifie pas les fichiers à la main sur le serveur : repère la différence avec `git status`.
- `docker compose up -d --build` reconstruit l'image sur le serveur puis remplace le conteneur. Le site reste servi par l'ancienne version pendant le build, et la coupure se limite à quelques secondes au remplacement. Si rien n'a changé, Compose ne recrée pas le conteneur.

Vérifie ensuite que le site répond :

```bash
docker compose ps                     # le conteneur doit être « healthy »
curl -I http://127.0.0.1:3000/        # doit répondre 200
```

Pour libérer l'espace des anciennes images après plusieurs mises à jour :

```bash
docker image prune
```

> N'utilise pas `docker system prune` ni `docker volume prune` sur un serveur qui héberge d'autres conteneurs : ils suppriment aussi des données qui ne concernent pas ce site.

## Retour arrière

Pour revenir à une version précédente du site :

```bash
git log --oneline -5                  # repérer le commit à restaurer
git checkout <commit>
docker compose up -d --build
```

Pour revenir ensuite à la dernière version :

```bash
git switch main
git pull --ff-only
docker compose up -d --build
```

## Logs et dépannage

```bash
docker compose logs -f web            # suivre les logs
docker compose ps                     # état et santé du conteneur
docker compose restart web            # redémarrer sans reconstruire
```
