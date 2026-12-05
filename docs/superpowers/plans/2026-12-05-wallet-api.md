# Wallet API Implementation Plan

**Status** The shared Express app implements health, registration, login, balance reads, deposits, transfers, and searchable transaction history. Netlify builds the React client and applies TypeORM migrations to the configured PostgreSQL database before publishing.

**Goal** Deliver a wallet that creates accounts, deposits integer paise, transfers funds without overdrawing, and reads balances. Show a successful transfer and a refused transfer in automated tests. The submission belongs in a public Git repository and should start locally with one command.

**Stack** Express 5, strict TypeScript on Node.js 24, TypeORM with PostgreSQL (`pg`) and MySQL 8.4 (`mysql2`), Node's test runner through `tsx`, React with Vite, and Netlify Functions via `serverless-http`.

## Design and boundaries

The user module owns registration, login, credential validation, and JWT authentication. The wallet module owns balance reads, deposits, transfers, and account ownership checks. `createApp({ users, wallet, jwtSecret })` mounts the public user router before JWT middleware and the protected wallet router after it. Both services use the existing TypeORM account entity and schema.

Use one configured database per environment so instances agree on balances. Use TypeORM repositories for reads and writes, `DataSource.transaction` for balance mutations, and TypeORM schema methods for migrations. For local development, set `DATABASE_URL` to PostgreSQL or MySQL, apply the migrations, and start the app with `npm start`. Netlify uses the connection URL's TLS settings. The user owns deployment. [Netlify database drivers](https://docs.netlify.com/build/data-and-storage/netlify-database/tooling/)

## File structure

### Separate application folders

- [x] Move each application, its package files, and its tests into `backend/` or `frontend/`. Keep the local database configuration ignored under `backend/`.
- [x] Keep the combined Netlify deployment configuration at the repository root. Build `frontend/dist`, apply backend migrations, and bundle `backend/netlify/functions`.
- [x] Add app-specific local setup, test, and production instructions. Verify the backend type check, both test suites, the frontend build, and local Netlify bundling from the new paths.

| Path | Responsibility |
| --- | --- |
| `backend/src/app.ts`, `backend/src/server.ts` | App and service composition, health route, error responses, and local HTTP listener |
| `backend/src/config/env.ts` | Environment configuration |
| `backend/src/modules/user/` | Public registration and login routes, credential schemas, password hashing and verification, and JWT authentication |
| `backend/src/modules/wallet/` | Protected routes, ownership checks, validation, balance and transaction use cases |
| `backend/src/infrastructure/database/` | PostgreSQL and MySQL data source configuration, shared entities, migration runner, and TypeScript migrations |
| `backend/src/shared/` | Balance conversion, UUID validation, and HTTP errors |
| `backend/netlify/functions/api.ts`, `netlify.toml` | Netlify handler, deployment build and migrations, and `/api/*` rewrite |
| `backend/tests/`, `frontend/tests/` | API integration and unit tests, and browser-side money tests |
| `frontend/src/`, `frontend/vite.config.ts` | React client, Vite development proxy, and production build |
| `docs/architecture.md`, `docs/api.http` | Architecture overview and HTTP request examples |
| `backend/`, `frontend/` package and TypeScript configuration | Independent scripts, lockfiles, and type checking |
| `backend/.env.example`, `.gitignore`, `.nvmrc` | Example backend configuration, ignored local files, and Node version |
| `README.md`, `backend/README.md`, `frontend/README.md` | Repository overview and app-specific setup and production instructions |
| `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/wallet-context.mdc`, `skills/wallet-api-development/SKILL.md` | Shared context and development workflow |

## API contract

### Netlify PostgreSQL

- [x] Select PostgreSQL or MySQL from the database URL. Keep TypeORM migration history per database and preserve exact integer paise under each driver.
- [x] Use `DATABASE_URL` for a manually supplied URL and fall back to Netlify's `NETLIFY_DB_URL`. Run migrations during the Netlify build before publishing the site. Serialize PostgreSQL migration runs and keep the schema changes transactional.
- [x] Publish `frontend/dist` and route `/api/*` to the shared Express app in a Netlify Function. Reuse the TypeORM pool within a function instance.
- [x] Exempt the public `PORT` key from Netlify secret scanning and verify that scanning stays enabled.
- [x] Verify generated PostgreSQL and MySQL DDL and package the function locally using Netlify's bundler.
- [ ] Verify migrations and the authenticated wallet flow with an isolated PostgreSQL database, and test the public API rewrite.

### React client and transaction history

- [x] Show the complete counterparty account ID for sent and received transfers in the list. Verify at desktop, tablet, and mobile widths down to 320px.
- [x] Use whole paise for wallet form amounts, displayed balances, transaction history, and confirmations. Verify the paise formatter, input validation, and React production build.

- [x] Add an owner-only `GET /api/accounts/:id/transactions?q=&page=1` route. Return up to ten transactions newest first, with `hasMore` for pagination. Search the full ledger for the signed-in account by transaction or account ID prefix, or by `deposit`, `sent`, or `received`.
- [x] Add the responsive React client in `frontend/` with Vite, TypeScript, and components from the shadcn/ui registry. Connect registration, login, balance, deposits, transfers, and searchable history with transaction details to the Express API through an `/api` proxy in development.
- [x] Verify the API suite, frontend build, and desktop and mobile browser flows with stubbed API responses. Document the local setup.
- [ ] Verify history and search against migrated MySQL with a dedicated `TEST_DATABASE_URL`.

An account response has `accountId` (a generated UUID) and `balancePaise` (an integer). Send POST bodies with `Content-Type: application/json` and only the listed fields.

| Method and path | Body fields | Success |
| --- | --- | --- |
| `GET /api/health` | — | `200` with `{"status":"ok"}`. Checks the HTTP process only. |
| `POST /api/accounts` | `username`, `email`, `password` | `201` with the new account and zero balance |
| `POST /api/login` | `email`, `password` | `200` with `{"token":"..."}` |
| `GET /api/accounts/:id/balance` | — | `200` with the account |
| `POST /api/accounts/:id/deposits` | `amountPaise` | `200` with the updated account |
| `POST /api/transfers` | `fromAccountId`, `toAccountId`, `amountPaise` | `200` with `fromAccount` and `toAccount` containing the updated balances |

Health, registration, and login are public. Wallet requests send `Authorization: Bearer <token>`. Login issues an HS256 token with the account UUID as its subject and a one-hour expiration. Verify the signature, subject, and expiration before parsing protected request bodies. Use `401 unauthorized` for a missing or invalid token, `401 invalid_credentials` for incorrect login credentials, `403 forbidden` when the token does not own the requested or source account, and `409 account_exists` for a duplicate username or email.

Use `{"error":{"code":"...","message":"..."}}` for errors. Use `400` for malformed JSON, invalid IDs or amounts, and self-transfers, `404` for unknown routes and accounts, and `409` for insufficient funds or a credit above the balance limit. Use stable codes `invalid_request`, `invalid_amount`, `same_account`, `account_not_found`, `route_not_found`, `insufficient_funds`, and `balance_limit_exceeded`. Return a generic `500` with `internal_error` for unexpected failures.

Positive amounts must pass `Number.isSafeInteger` and be at least one. Cap balances at `9_007_199_254_740_991` so stored values can be represented exactly as JSON numbers. Store paise as `BIGINT UNSIGNED` in InnoDB and `BIGINT` with check constraints in PostgreSQL. Configure the drivers to return large integers as strings, use `BigInt` for calculations, and enforce the upper bound under lock before writes. Convert validated balances to JSON numbers at the store boundary. Validate and normalize UUIDs to lowercase before account comparisons and lock ordering. A refused operation leaves balances unchanged.

## Schema work completed ahead of the HTTP stages

The steps below use paths and commands relative to `backend/`.

- [x] Define and test the request schemas in `src/modules/wallet/wallet.schema.ts`. Amounts are positive safe integers and UUIDs are normalized before use. Business rules such as insufficient funds and same-account transfers belong to the service and repository stages.
- [x] Define the account entity and registered TypeORM migration, add `npm run db:migrate`, and verify the generated MySQL DDL. Run the live migration and balance round-trip test when a dedicated `TEST_DATABASE_URL` is available.

## Step 1. HTTP scaffold and health test · 8 minutes

- [ ] Add Express and Supertest to the Node 24 package and update the npm lockfile. Add the health test first. It expects `GET /api/health` to return `200` and `{"status":"ok"}`. Run `node --import tsx --test tests/integration/health.test.ts` before adding the route.
- [ ] Implement `createApp` and the health route in `src/app.ts`. Keep the health handler independent of the database. Verify the focused test passes without a database. Wire the local listener once the repository is available in step 2.

## Step 2. Create accounts and read balances · 12 minutes

- [x] Register with username, email, and a salted password hash. Add email/password login and issue a one-hour bearer token.
- [x] Verify public routes and JWT enforcement with the HTTP tests. On Node.js 24 the auth regression test passes and type checking succeeds.
- [ ] Verify registration and login against persisted accounts with a dedicated `TEST_DATABASE_URL`.
- [x] Separate user and wallet routing, schemas, and services. Verify public and protected routes and user credential validation in the HTTP and schema suites. Keep the account entity and migrations shared.

- [ ] Cover a zero starting balance and a `404` for an unknown account in the HTTP integration suite. Apply the registered migrations through `TEST_DATABASE_URL` before running wallet tests. [TypeORM schema migration API](https://typeorm.io/docs/migrations/api/)
- [ ] Implement `createAccount()` and `getBalance(accountId)` in the service and repository. Mount the wallet router under `/api` and add the JSON error middleware. Wire `src/server.ts` to the wallet and call `listen()` there. Run the focused tests and `npm test`.

## Step 3. Deposit · 10 minutes

- [ ] Add tests showing a deposit of 50 paise is reflected by a balance read. Include malformed JSON, invalid amounts such as `0`, `-1`, `1.5`, and `"50"`, and a deposit that would overflow the balance limit. Check that rejected deposits leave balances intact. Run the focused tests before writing the handler.
- [ ] Add `deposit(accountId, amountPaise)`. Within `DataSource.transaction`, use the transaction manager's repository to fetch the account with `pessimistic_write`, check the balance limit, and save the updated balance. Map missing accounts and balance conflicts separately. Run `npm test` against MySQL.

## Step 4. Transfer and prove the invariant · 15 minutes

- [ ] Write the two required HTTP tests first. With 100 paise at the source and 20 at the destination, transferring 30 returns balances of 70 and 50. Attempting to transfer 101 returns `409 insufficient_funds` and leaves 100 and 20. Re-read both balances in each test. Also check that a missing destination, a self-transfer, and a credit above the balance limit leave existing balances intact. Observe the failures before adding the route.
- [ ] Implement `transfer(fromAccountId, toAccountId, amountPaise)` in `DataSource.transaction`. Get the account repository from the callback's entity manager. Fetch and lock each row with a separate `findOne` call using `pessimistic_write`, in ascending canonical UUID order. Check both accounts exist, check available funds and destination capacity, then save both updated balances before returning. Let an error leave the callback so TypeORM rolls back. Match the response to the original source and destination IDs. [TypeORM transactions](https://typeorm.io/docs/transactions/) · [TypeORM lock options](https://typeorm.io/docs/working-with-entity-manager/find-options/)
- [ ] Add a concurrency test for twelve simultaneous 30-paise transfers against a source funded with 100. Assert three successes and final balances of 10 and 90.
- [ ] Implement idempotency keys with request replay and the money write committed in the same transaction. Add the idempotency migration and HTTP tests with the feature.

## Step 5. Run locally and prepare the Netlify handoff · 15 minutes

- [ ] Document the initial local setup with `npm ci`, `DATABASE_URL` pointing to MySQL 8.4, and `npm run db:migrate`. Verify `npm start` launches the service after setup. Document `npm test` with `TEST_DATABASE_URL` pointing to a dedicated MySQL database. Keep credentials out of tracked files.
- [x] Add the shared Express app to a Netlify function and configure the `/api/*` rewrite. Build the React client and run the TypeORM migration before publishing. Document `DATABASE_URL` for Builds and Functions, `JWT_SECRET` for Functions, and the fallback to Netlify's `NETLIFY_DB_URL`. Reuse a small TypeORM pool per function instance. [Express rewrite](https://docs.netlify.com/build/frameworks/framework-setup-guides/express/)
- [ ] In the README, document the startup command, tests, API examples, Netlify steps, and idempotency as the first improvement. Inspect tracked files for secrets and employer code before publishing to a public Git repository. A live URL is optional. Hand the deploy steps to the user.

After each step, record what changed and what passed in `AGENTS.md`, and update this checklist. Update the skill if an implementation decision changes the workflow or a safety invariant.
