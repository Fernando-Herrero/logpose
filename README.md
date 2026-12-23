# LogPose

[![CI](https://github.com/Fernando-Herrero/logpose/actions/workflows/ci.yml/badge.svg)](https://github.com/Fernando-Herrero/logpose/actions/workflows/ci.yml)

A web app for One Piece fans: mark the episodes you have watched, level up and post with other fans.

**[Open the demo](https://onepiece-final-project-web.vercel.app/en)** and choose “Continue as guest”. You get your own account, no sign-up, and it is deleted after 24 hours.

![Marking an episode as watched: the XP goes up, the arc bar fills and the next episode appears](docs/images/progress.gif)

| Series                                                                               | Community                                                   | Profile                                                              |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------------------------------- |
| ![Series page with the current episode and the list of sagas](docs/images/serie.jpg) | ![Feed with posts from the crew](docs/images/community.jpg) | ![Profile with ranking and series progress](docs/images/profile.jpg) |

## What it does

- **Series:** 11 sagas, 54 arcs and 1,180 episodes, with the manga chapters each episode adapts. You can skip filler and see the date you will reach an arc.
- **Progress:** XP, levels, pirate ranks and avatars that unlock as characters join the crew.
- **Community:** posts with images, comments, likes, bookmarks and retweets, visible to everyone, to followers or only to you.
- **Search:** people by name or username, and posts by their words, only among what you can see.
- **Notifications:** follows, likes, bookmarks, retweets, comments and replies, with an unread count and a setting for each kind.
- **Admin panel:** users, warnings and suspensions, contact messages and failed notifications.
- **Three languages** (Spanish, English and Japanese) and accessibility settings for text size, contrast and motion.

Not built yet: collectible cards.

Lighthouse on the landing page, December 2026: 99 in performance on desktop and 85 on mobile; 100 in accessibility, best practices and SEO on both.

## How it fits together

```mermaid
flowchart LR
  B[Browser] --> W["Next.js<br/>Vercel"]
  W -- "/api, same origin" --> A["NestJS API<br/>Oracle Cloud"]
  A --> M[("MongoDB<br/>Atlas")]
  A -. "event, same transaction" .-> M
  K["Worker<br/>own process"] -- "takes events, retries" --> M
```

| Folder               | What is in it                                                         |
| -------------------- | --------------------------------------------------------------------- |
| `apps/web`           | Next.js 16 (Pages Router), Tailwind 4, Radix Themes, TanStack Query   |
| `apps/api`           | NestJS 12 with oRPC and the native MongoDB driver, plus the worker    |
| `packages/contracts` | oRPC contracts and Zod schemas: each endpoint is typed once, for both |

Every push to `main` runs lint, types, tests and build; then CI builds the API image and deploys it.

## Decisions worth a look

The [decision records](docs/adr/) are in Spanish. These four explain the most:

- **[Private data is a type, not a check](docs/adr/0006-que-ve-cada-audiencia.md).** A profile comes back as `full` or `public`. Reading `email` without checking which one does not compile.
- **[Opaque sessions instead of JWT](docs/adr/0016-sesiones-opacas-en-mongo.md).** Changing your password closes every other session, which the previous JWT could not do. The database stores only the token's hash.
- **[Deleting an account is one transaction](docs/adr/0017-borrar-una-cuenta-es-fisico-y-transaccional.md).** Posts, likes, follows and counters all go, or none do.
- **[Notifications go through a queue in MongoDB](docs/adr/0020-notificaciones-por-cola-en-mongo.md).** The like and its event are saved together. A separate worker delivers it, and after six failed attempts an admin can retry it.

## Run it locally

You need Node 26.15.0, pnpm 12.29 and Docker. MongoDB runs as a replica set because the app uses transactions.

```bash
docker compose up -d
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm install
pnpm dev
```

The web app opens at http://localhost:3000, and the API docs at http://localhost:4000/api/orpc. Uploading images needs Cloudinary keys in `apps/api/.env`.

The worker that delivers notifications and deletes expired guests is a separate process: after `pnpm build`, start it with `pnpm --filter @logpose/api run start:worker`.

More: [glossary](GLOSSARY.md) and [code conventions](docs/CONVENTIONS.md), both in Spanish.

---

A non-commercial fan project. One Piece belongs to Eiichiro Oda, Shueisha and Toei Animation.
