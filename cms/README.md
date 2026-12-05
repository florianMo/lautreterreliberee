# Administration du contenu (Strapi)

Strapi 5, avec une base Postgres. C'est ici que l'association saisit le contenu du site. Ce dossier ne contient que la configuration et la structure des contenus ; le contenu lui-même est dans la base et dans les médias, pas dans Git (voir « Sauvegarde quotidienne » du [README principal](../README.md)).

## Les contenus

| Type | Contenu | Où il apparaît |
|---|---|---|
| **Événement** | titre, texte | Page d'accueil, du plus récent au plus ancien (ordre de création) |
| **Page** | titre, adresse (« slug »), texte | Association, rucher école, bibliographie, mentions légales… |
| **Ardoise (balade sonore)** | numéro, titre, texte de l'ardoise, transcription, fichier audio | `/balade-sonore/<numéro>` |

Un contenu n'est visible sur le site qu'une fois **publié** (bouton *Publish*). Le site peut mettre jusqu'à une minute à refléter une modification.

La structure des contenus (champs, types) est définie dans `src/api/*/content-types/*/schema.json`. L'interface de création de types est désactivée en production : on modifie la structure dans le code, pas dans l'administration.

## Guide de l'éditeur

### Un événement

1. *Content Manager → Événement → Create new entry*.
2. **titre** : s'affiche dans le bandeau noir (par exemple « Conférence de Rémi Luglia »).
3. **contenu** : le texte de l'événement. Par convention, dans cet ordre :
   - un **Titre** (« Heading 2 » dans l'éditeur) avec la date (« Samedi 11 octobre 2025, Luynes ») : grand titre noir ;
   - un **Sous-titre** (« Heading 3 ») avec l'intitulé précis (en rouge) ;
   - la ligne d'horaire et de lieu **en gras seul** (« 19h - Halle de Luynes ») : elle s'affiche en rouge ;
   - le texte de présentation, éventuellement en italique, puis les paragraphes suivants.
4. **Publish**.

Les événements sont classés par date de création, du plus récent au plus ancien. Un événement modifié ne change pas de place.

### Mise en forme du texte

Pour un guide pas à pas destiné aux éditeurs, voir [docs/guide-editeur.md](../docs/guide-editeur.md).

La barre d'outils propose : **Titre** et **Sous-titre** (« Heading 2 » et « Heading 3 »), gras, italique, liste à puces, liste numérotée, citation, lien, image. Le style (polices, couleurs, tailles) est géré par le site, pas par l'éditeur.

- Pour un lien vers un **PDF**, ajoute-le seul dans son paragraphe : il est centré, comme « Version PDF » sur la page de l'association. Téléverse d'abord le PDF dans la médiathèque, puis lie-le.
- Un paragraphe qui ne contient qu'un lien vers un fichier **MP3** s'affiche comme un lecteur audio.
- Les titres reçoivent automatiquement une ancre (`#titre-de-la-section`), utile pour faire un sommaire avec des liens.

### Les images

Insère une image avec le bouton image (elle vient de la médiathèque). Un clic sur l'image ouvre ses réglages :

- **alignement** : à gauche, au centre, à droite. À gauche ou à droite, le texte s'enroule autour de l'image sur le site ;
- **taille** en pixels (ou poignée de redimensionnement à la souris) ;
- **texte alternatif** : décris l'image pour les personnes qui ne la voient pas ;
- **légende** : s'affiche sous l'image sur le site (elle n'apparaît pas dans l'éditeur).

**Grille d'images** : des images **redimensionnées** (largeur fixée), placées **à la suite**, s'affichent en grille de deux colonnes (une colonne sur téléphone). Les images laissées à leur taille d'origine restent empilées. L'éditeur montre la même disposition.

## Développer

```bash
docker compose up -d --build        # Strapi + Postgres, administration sur http://localhost:1337/admin
```

Le projet est configuré par `config/` : `plugins.ts` (éditeur de texte et son préréglage « association »), `middlewares.ts`, `server.ts` (adresse publique et proxy, via `PUBLIC_URL` et `IS_PROXIED`), `database.ts`. Les variables d'environnement se déclarent dans `.env` (modèle : `.env.example`).

Éditeur de texte : plugin [TipTap pour Strapi](https://market.strapi.io/plugins/@notum-cz-strapi-plugin-tiptap-editor) (licence MIT). Le contenu est stocké en JSON TipTap ; le site le convertit en HTML (`web/server/utils/tiptap.ts`).

Courriels : le fournisseur SMTP (`@strapi/provider-email-nodemailer`) n'est actif que si `SMTP_HOST` est défini dans `.env` (voir « Envoi de courriels » dans [DEPLOY.md](../DEPLOY.md)). En local, un faux serveur SMTP comme [Mailpit](https://mailpit.axllent.org/) permet de tester sans rien envoyer.

Les modifications du schéma ou de `config/` demandent de reconstruire l'image : `docker compose up -d --build`.
