# syntax=docker/dockerfile:1

# --- Étape 1 : build de l'admin et du code TypeScript ---
FROM node:24-alpine AS build
RUN apk add --no-cache build-base vips-dev
WORKDIR /opt/app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev && mkdir -p public/uploads

# --- Étape 2 : image finale ---
FROM node:24-alpine
RUN apk add --no-cache vips-dev
ENV NODE_ENV=production
# Les fichiers sont copiés directement avec le bon propriétaire (COPY --chown) : un « chown -R » après coup
# recopierait chaque fichier de node_modules dans une nouvelle couche, ce qui est très lent sur un disque dur.
RUN mkdir -p /opt/app && chown node:node /opt/app
WORKDIR /opt/app
COPY --from=build --chown=node:node /opt/app ./
USER node
EXPOSE 1337
CMD ["npm", "run", "start"]
