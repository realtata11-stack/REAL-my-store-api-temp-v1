# My Store API

The API of the My Store shop: the shop's storefront gets its products from it and sends it orders.

## Language

- Talk to the user in Thai. Keep technical terms in English.
- Write specs and tickets in Thai with English technical terms.
- Write code, comments and commit messages in English.

## What to build

- The client's request is `docs/brief/client-brief.md`. Read it before planning any work.
- The shop's products and categories are JSON files in `prisma/seed-data/`. Seed the database from them and leave the files unedited. `NOTICE.md` in that folder says where they came from.

## Fixed decisions

- NestJS 12 on Node 24 as ES modules, PostgreSQL 18 in Docker, Prisma 7, DTOs checked by the global `ValidationPipe`, `ConfigModule`, Swagger at `/api`, Vitest with supertest, Oxlint.
- This NestJS is likely newer than the one you know. https://docs.nestjs.com/llms.txt indexes its documentation.
- Prisma stays on version 7. `prisma@latest` is a release candidate of version 8, whatever the CLI's update notice says.
- Every schema change is a migration: `npx prisma migrate dev --name <change>` locally, then `npx prisma generate`, and `npx prisma migrate deploy` in production. Never `prisma db push`.
- Addresses, the allowed CORS origin and secrets come from configuration. Read them through `ConfigService` and add each new variable to `.env.example`. Never hard-code them.
- Every other choice (data model, status codes, folder structure) is open. Agree it with the user before adding a dependency.

## Checks

- `npm run check` runs typecheck, lint, the e2e tests and the build. It must pass before every commit.
- Run one part alone with `npm run typecheck`, `npm run lint`, `npm run test:e2e` or `npm run build`.
- The check runs only the tests in `test/`. They call the API over HTTP against a throwaway database that `npm run test:e2e` starts on port 5434, migrates and removes.
- When the e2e tests fail, that database stays up with its data. Remove it with `npm run posttest:e2e`.

## Agent skills

### Issue tracker

Specs and tickets are local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The default five labels. New specs and tickets get `ready-for-agent`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.
