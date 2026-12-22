# One Piece LogPose

[![CI](https://github.com/Fernando-Herrero/logpose/actions/workflows/ci.yml/badge.svg)](https://github.com/Fernando-Herrero/logpose/actions/workflows/ci.yml)

Aplicación web para fans de **One Piece**: seguir la serie episodio a episodio, compartir posts con otros fans y, más adelante, coleccionar cartas que se desbloquean con el progreso.

## Qué funciona hoy

- Registro e inicio de sesión con cookie.
- Serie completa por sagas, arcos y episodios: 11 sagas, 54 arcos y 1180 episodios.
- Comunidad: posts con imágenes, likes, guardados y retweets, con visibilidad pública, para seguidores o privada.
- Perfiles con seguimiento y ajustes de privacidad, accesibilidad y premium (pago simulado).
- Progreso en la serie con XP, niveles y avatares que se desbloquean.
- Formulario de contacto, también sin cuenta.
- Panel de admin: usuarios, avisos y suspensión de cuentas, mensajes de contacto, notificaciones fallidas y catálogo de la serie.

Pendiente: cartas, comentarios, página de notificaciones y búsqueda.

## Estructura

```
apps/web/            → Next.js 16 (Pages Router), Tailwind 4, Radix Themes y TanStack Query. Puerto 3000
apps/api/            → NestJS 12 con @orpc/nest y MongoDB. Puerto 4000
packages/contracts/  → contratos oRPC y schemas Zod que comparten las dos apps
```

La web llama a la API con un cliente oRPC tipado desde `packages/contracts`, así que los tipos y la validación de cada endpoint se escriben una vez.

## Arrancar en local

Requisitos: Node 26.15.0 (`.node-version`), pnpm 12.29 y un MongoDB en replica set, porque borrar una cuenta usa una transacción. Atlas ya lo es; en local, `docker compose up -d` levanta uno en el puerto 27017 que vale con el `MONGODB_URI` de `.env.example`.

```bash
docker compose up -d
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm install
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/health/ y Swagger en http://localhost:4000/api/orpc
- Worker: proceso aparte, sin puerto, que entrega los avisos pendientes y borra las cuentas de invitado caducadas (`apps/api/src/worker.ts`). En producción se arranca con `pnpm --filter @logpose/api run start:worker`, junto a la API.

Las imágenes de los posts necesitan las claves de Cloudinary en `apps/api/.env`. Otros scripts: `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm type-check` y `pnpm format`.

## Documentación

- [GLOSSARY.md](GLOSSARY.md): vocabulario del dominio.
- [docs/CONVENTIONS.md](docs/CONVENTIONS.md): convenciones de código, de Radix UI y de la API Nest.
- [docs/adr/](docs/adr/): decisiones de arquitectura con su porqué.
