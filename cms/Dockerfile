# syntax=docker/dockerfile:1

# --- Étape 1 : build de l'admin et du code TypeScript ---
FROM node:24-alpine AS build
RUN apk add --no-cache build-base vips-dev
WORKDIR /opt/app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# --- Étape 2 : image finale ---
FROM node:24-alpine
RUN apk add --no-cache vips-dev
ENV NODE_ENV=production
WORKDIR /opt/app
COPY --from=build /opt/app ./
RUN mkdir -p public/uploads && chown -R node:node /opt/app
USER node
EXPOSE 1337
CMD ["npm", "run", "start"]
