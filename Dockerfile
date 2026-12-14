FROM node:26.15.0-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.29.0
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=@logpose/api
RUN pnpm --filter=@logpose/api --prod --legacy deploy /api

FROM node:26.15.0-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /api .
USER node
CMD ["node", "dist/main.js"]