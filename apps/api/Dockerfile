## Usa dos etapas: en la primera compila, y la imagen final solo lleva lo necesario para ejecutar, así pesa menos.

FROM node:26-alpine AS build
RUN npm install -g pnpm@10
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter ./apps/api...
COPY apps/api apps/api
# Genera el cliente de Prisma. No se conecta a la base: la URL es solo para que el comando no se queje.
RUN cd apps/api && DATABASE_URL="mysql://build:build@localhost:3306/build" pnpm exec prisma generate
RUN pnpm --filter ./apps/api run build

FROM node:26-alpine
RUN npm install -g pnpm@10
WORKDIR /app
ENV NODE_ENV=production
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --prod --filter ./apps/api...
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
EXPOSE 3000
CMD ["node", "apps/api/dist/src/server.js"]
