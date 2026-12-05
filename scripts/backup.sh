#!/bin/sh
# Sauvegarde de la base Strapi (Postgres) et des médias, avec rotation.
# Usage : scripts/backup.sh [dossier de destination] [nombre de sauvegardes à garder]
# À lancer depuis le dossier du dépôt (là où se trouve compose.yaml), par exemple chaque nuit avec cron.
set -eu

DEST="${1:-$HOME/sauvegardes-lautreterreliberee}"
KEEP="${2:-14}"
STAMP="$(date +%F_%H%M)"
mkdir -p "$DEST"
chmod 700 "$DEST"

# Base de données
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner' | gzip > "$DEST/base-$STAMP.sql.gz"

# Médias (images, PDF, audio)
docker compose exec -T cms tar -C /opt/app/public -cf - uploads | gzip > "$DEST/medias-$STAMP.tar.gz"

# Rotation : on garde les N dernières sauvegardes de chaque type
for prefix in base medias; do
  ls -1t "$DEST"/"$prefix"-* 2>/dev/null | tail -n +"$((KEEP + 1))" | while read -r f; do rm -f "$f"; done
done

echo "Sauvegarde terminée dans $DEST :"
ls -lh "$DEST" | tail -n 4
