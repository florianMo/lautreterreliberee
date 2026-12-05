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

Depuis la racine du dépôt (ou d'une copie des sources) :

```bash
docker compose up -d --build
```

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

## Mettre à jour le site

Récupère les nouvelles sources (`git pull --ff-only`, ou copie des fichiers), puis reconstruis l'image et relance le conteneur :

```bash
docker compose up -d --build
```

Le build a lieu sur la machine où la commande est lancée. Compose remplace le conteneur une fois la nouvelle image prête : la coupure se limite à quelques secondes.

Pour libérer l'espace des anciennes images après plusieurs mises à jour :

```bash
docker image prune
```

## Retour arrière

```bash
git log --oneline -5                  # repérer le commit à restaurer
git checkout <commit>
docker compose up -d --build
```

## Logs et dépannage

```bash
docker compose logs -f web            # suivre les logs
docker compose ps                     # état et santé du conteneur
docker compose restart web            # redémarrer sans reconstruire
```
