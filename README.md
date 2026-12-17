# NestJS App

### Commands

- Help
  nest g -h

- Folder
  nest g mo --no-spec modules/todo
  nest g co --no-spec modules/todo
  nest g s --no-spec modules/todo

- Flat
  nest g mi --no-spec --flat middlewares/logger
  nest g f --no-spec --flat filters/http-exception
  nest g f --no-spec --flat filters/every-exception
  nest g pi --no-spec --flat pipes/zod-validation
  nest g gu --no-spec --flat guards/auth
  nest g d --no-spec --flat decorators/roles
  nest g itc --no-spec --flat interceptors/transform
  nest g cl --no-spec --flat config/app.config
  nest g pr --no-spec --flat providers/session-auth.provider

### Packages

- Install
  pnpm add -D prettier-plugin-organize-imports

  pnpm add zod
  pnpm add @nestjs/config

  pnpm add @nestjs/drizzle drizzle-orm@rc pg dotenv
  pnpm add -D drizzle-kit@rc @types/pg tsx

  pnpm add @nestjs/authentication
  pnpm add @nestjs/passport passport @nestjs/jwt passport-jwt
  pnpm add -D @types/passport-jwt

  pnpm add @nestjs/mail
  pnpm add @nestjs/outbox

  pnpm add @nestjs/throttler

  pnpm add @nestjs/throttler

  pnpm add @simplewebauthn/server

### Errors

- Error 1
  Error [ERR_REQUIRE_ESM]: require() of ES Module @nestjs/common/index.js from @nestjs/throttler/dist/throttler.decorator.js not supported.

Fix - Vercel has a specific configuration for this situation: it disables experimental require() support for ES modules by default. Vercel officially documents that you can enable it with:

```bash
NODE_OPTIONS=--experimental-require-module
```
