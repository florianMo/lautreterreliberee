# Mettre à jour le site : mode d'emploi

Ce guide s'adresse aux membres de l'association qui modifient le contenu du site (événements, pages, balade sonore). Il ne demande aucune connaissance technique.

Les textes et les images se modifient dans une interface web appelée **l'administration**. Ce que vous y enregistrez apparaît ensuite sur le site, sans rien installer.

## 1. Se connecter

1. Ouvrez **https://admin.lautreterreliberee.fr/admin** dans votre navigateur.
2. Saisissez votre adresse mail et votre mot de passe.

**Mot de passe oublié ?** Sur la page de connexion, cliquez sur **Forgot your password?** (« Mot de passe oublié ? »), saisissez votre adresse mail : vous recevez un message avec un lien pour choisir un nouveau mot de passe. Pensez à regarder dans les courriers indésirables.

**Interface en anglais ?** Elle l'est souvent au premier lancement. Cliquez sur votre pastille (vos initiales, en bas à gauche), puis sur **Profile**, et choisissez le français dans **Interface language**. Dans la suite de ce guide, les noms des boutons sont donnés en anglais, avec leur traduction.

## 2. Les trois types de contenu

Dans le menu de gauche, ouvrez **Content Manager** (« Gestionnaire de contenu »). Vous y trouvez :

| Menu | Ce que c'est | Où ça s'affiche sur le site |
|---|---|---|
| **Événement** | un événement (conférence, balade, atelier…) | page d'accueil, du plus récent au plus ancien |
| **Page** | une page de texte (association, rucher école, bibliographie, mentions légales…) | la page correspondante du site |
| **Ardoise (balade sonore)** | une étape de la balade sonore, avec son audio | `/balade-sonore/` suivi du numéro |

Les images, PDF et fichiers audio sont rangés dans la **Media Library** (« Médiathèque »), icône d'images dans la barre de gauche.

## 3. Créer un événement

1. **Content Manager → Événement**, puis le bouton **Create new entry** (« Créer une entrée »).
2. **titre** : le nom de l'événement. Il s'affiche dans le grand bandeau noir. Exemple : « Conférence de Rémi Luglia ».
3. **contenu** : le texte. Pour que l'événement ressemble aux autres, suivez cet ordre :
   - une ligne en **Heading 2** (« Titre ») avec la date : « Samedi 11 octobre 2025, Luynes » (grand titre noir) ;
   - une ligne en **Heading 3** (« Sous-titre ») avec l'intitulé précis (en rouge) ;
   - la ligne d'horaire et de lieu **en gras** : « 19h - Halle de Luynes » (elle s'affiche en rouge) ;
   - ensuite le texte de présentation, en paragraphes.
4. Cliquez sur **Publish** (« Publier »). L'événement apparaît sur le site en moins d'une minute.

Les événements sont classés **par date de création**, du plus récent au plus ancien : un nouvel événement apparaît tout en haut. Un événement que vous modifiez plus tard ne change pas de place.

## 4. Modifier un contenu existant

1. Ouvrez le contenu dans **Content Manager** et cliquez sur la ligne voulue.
2. Modifiez le texte ou les images.
3. **Cliquez sur Publish pour mettre à jour le site.** C'est le point à retenir : le bouton **Save** (« Enregistrer ») garde vos modifications en brouillon, mais le site continue d'afficher l'ancienne version tant que vous n'avez pas cliqué sur **Publish**.

Les modifications publiées apparaissent sur le site **au plus une minute plus tard**.

Pour retirer un contenu du site sans le supprimer, ouvrez le menu « **…** » en haut à droite de la fiche et choisissez **Unpublish** (« Dépublier »).

## 5. Mettre en forme le texte

La barre d'outils au-dessus du texte propose :

| Bouton | Effet |
|---|---|
| menu **Paragraph** | choisir le type de la ligne en cours : **Paragraph** (texte normal), **Heading 2** (titre) ou **Heading 3** (sous-titre) |
| menu **SEO Tag** | à ignorer : laissez-le tel quel |
| **B** et *I* | gras et italique |
| listes | liste à puces ou liste numérotée |
| guillemets | citation |
| chaîne | ajouter un lien |
| image | insérer une image |

La police, les couleurs et les tailles sont gérées par le site : vous n'avez pas à vous en occuper.

**Ajouter un lien :** sélectionnez le texte, cliquez sur le bouton lien, collez l'adresse (commençant par `https://`).

**Lien vers un PDF :** ajoutez d'abord le PDF dans la **Media Library**, copiez son adresse, puis créez le lien comme ci-dessus. Mettez-le **seul sur sa ligne** : il s'affiche alors centré, comme « Version PDF » sur la page de l'association.

**Fichier audio (MP3) :** de la même façon, un lien vers un MP3 seul sur sa ligne s'affiche comme un lecteur audio.

## 6. Insérer des images

1. Cliquez sur le bouton image de la barre d'outils.
2. Choisissez une image déjà dans la médiathèque, ou ajoutez-en une depuis votre ordinateur (**Add new assets**).
3. Cliquez sur l'image dans le texte : une fenêtre de réglages s'ouvre.

| Réglage | À quoi il sert |
|---|---|
| **alignement** (gauche, centre, droite) | à gauche ou à droite, le texte vient se placer **à côté** de l'image sur le site |
| **taille** | largeur en pixels (ou tirez le point bleu au coin de l'image) |
| **Alt text** (texte alternatif) | décrit l'image pour les personnes qui ne la voient pas, et pour le référencement. À remplir pour chaque image. |
| **Caption** (légende) | s'affiche sous l'image sur le site |

**Plusieurs images côte à côte :** réduisez la taille de chaque image (par exemple 600 pixels), puis placez-les **l'une après l'autre**, sans texte entre elles. Elles forment alors une grille de deux colonnes sur le site (une seule colonne sur téléphone). Des images laissées à leur taille d'origine restent l'une sous l'autre.

Des photos très lourdes (plusieurs Mo) ralentissent le site : réduisez-les avant de les ajouter si vous le pouvez (1 500 pixels de large suffisent largement).

## 7. Les ardoises de la balade sonore

Chaque ardoise a un **numéro**, un **titre**, un **texte** (celui de l'ardoise sur le terrain), une **transcription** (le texte lu dans l'audio) et un **fichier audio** MP3. L'adresse de l'ardoise sur le site se déduit du numéro : l'ardoise 3 est sur `/balade-sonore/3`. **Ne changez pas les numéros** : les QR codes sur les ardoises pointent vers ces adresses.

## 8. Ce qu'il ne faut pas faire

- **Ne supprimez pas un fichier de la Media Library** s'il est utilisé : l'image disparaîtrait de toutes les pages où elle apparaît.
- **Ne changez pas l'adresse (slug) d'une page** : les liens vers cette page, y compris ceux de l'extérieur, cesseraient de marcher.
- **Ne partagez pas votre mot de passe.** Pour ajouter un nouvel éditeur, demandez à la personne qui gère le site : elle lui enverra une invitation par mail.

## 9. Un problème ?

| Problème | Que faire |
|---|---|
| Ma modification n'apparaît pas sur le site | Avez-vous cliqué sur **Publish** ? Sinon, attendez une minute et rechargez la page du site (touche F5, ou Ctrl+F5 si besoin). |
| Une image est énorme ou trop petite | Cliquez dessus et réglez sa taille. |
| L'image ne se place pas à côté du texte | Vérifiez l'alignement (gauche ou droite) et que l'image est placée juste avant le paragraphe qui doit l'entourer. |
| Je n'arrive plus à me connecter | Utilisez « Forgot your password? » sur la page de connexion. |
| Autre chose | Contactez la personne qui gère le site, avec l'adresse de la page concernée et, si possible, une capture d'écran. |
