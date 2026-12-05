# Wallet API Implementation Plan

**Status** TypeScript file scaffold prepared. Implementation starts with the health-route test when the user gives the go-ahead.

**Goal** Deliver a wallet that creates accounts, deposits integer paise, transfers funds without overdrawing, and reads balances. Show a successful transfer and a refused transfer in automated tests. The submission belongs in a public Git repository and should start locally with one command.

**Stack** Express 5, strict TypeScript on Node.js 24, MySQL 8.4 with TypeORM and `mysql2`, Node's test runner through `tsx`, Supertest, and Netlify Functions via `serverless-http`.

## Design and boundaries

Use a small service with three boundaries. The router validates input and maps HTTP responses. A wallet service owns use-case rules, including the ban on self-transfers. A TypeORM store owns MySQL transactions and checks balances under lock. `createApp({ wallet })` composes HTTP independently of a listener so tests, local execution, and the Netlify function use the same routes. Keep handlers in the router while they fit on one screen.

Use one MySQL store for local and Netlify use so instances agree on balances and the data survives a restart. Use TypeORM repositories for reads and writes, `DataSource.transaction` for balance mutations, and TypeORM schema methods for migrations. For local development, set `DATABASE_URL` to a local or managed MySQL database, apply the migration, and start the app with `npm start`. Netlify connects to managed MySQL over TLS through environment configuration. The user owns deployment. [TypeORM MySQL driver](https://typeorm.io/docs/drivers/mysql/) · [Netlify Functions environment variables](https://docs.netlify.com/build/functions/environment-variables/)

## File structure

| Path | Responsibility |
| --- | --- |
| `src/app.ts`, `src/server.ts` | Express app factory, health route, middleware, and local HTTP listener |
| `src/config/env.ts` | Environment configuration |
| `src/modules/wallet/wallet.routes.ts`, `wallet.schema.ts` | HTTP handlers and request validation |
| `src/modules/wallet/wallet.service.ts`, `wallet.types.ts`, `wallet.errors.ts` | Wallet use cases, contracts, and domain errors |
| `src/modules/wallet/wallet.repository.ts` | TypeORM access and transaction handling |
| `src/infrastructure/database/` | TypeORM data source, account entity, migration runner, and TypeScript migrations |
| `src/shared/money.ts`, `http-errors.ts` | Amount validation, balance conversion, and HTTP error translation |
| `netlify/functions/api.ts`, `netlify.toml` | Netlify handler and `/api/*` rewrite |
| `tests/unit/`, `tests/integration/`, `tests/helpers/` | Money tests, HTTP integration tests, and test app setup |
| `docs/architecture.md`, `docs/api.http` | Architecture overview and HTTP request examples |
| `package.json`, `package-lock.json`, `tsconfig.json`, `.nvmrc` | Scripts, pinned install, type checking, and Node version |
| `.env.example`, `.gitignore`, `README.md` | Example configuration, ignored local files, and reviewer instructions |
| `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/wallet-context.mdc`, `skills/wallet-api-development/SKILL.md` | Shared context and development workflow |

## API contract

All paths below use the same prefix locally and on Netlify. An account response has `accountId` (a generated UUID) and `balancePaise` (an integer). Create takes an empty request. For the other POST routes, send a JSON object with `Content-Type: application/json`.

| Method and path | Body fields | Success |
| --- | --- | --- |
| `GET /api/health` | — | `200` with `{"status":"ok"}`. Checks the HTTP process only. |
| `POST /api/accounts` | — | `201` with the new account and zero balance |
| `GET /api/accounts/:id/balance` | — | `200` with the account |
| `POST /api/accounts/:id/deposits` | `amountPaise` | `200` with the updated account |
| `POST /api/transfers` | `fromAccountId`, `toAccountId`, `amountPaise` | `200` with `fromAccount` and `toAccount` containing the updated balances |

Use `{"error":{"code":"...","message":"..."}}` for errors. Use `400` for malformed JSON, invalid IDs or amounts, and self-transfers, `404` for unknown routes and accounts, and `409` for insufficient funds or a credit above the balance limit. Use stable codes `invalid_request`, `invalid_amount`, `same_account`, `account_not_found`, `route_not_found`, `insufficient_funds`, and `balance_limit_exceeded`. Return a generic `500` with `internal_error` for unexpected failures.

Positive amounts must pass `Number.isSafeInteger` and be at least one. Cap balances at `9_007_199_254_740_991` so stored values can be represented exactly as JSON numbers. Store paise as `BIGINT UNSIGNED NOT NULL DEFAULT 0` in InnoDB. Configure the driver to return large integers as strings, use `BigInt` for calculations, and enforce the upper bound under lock before writes. Convert validated balances to JSON numbers at the store boundary. Validate and normalize UUIDs to lowercase before account comparisons and lock ordering. A refused operation leaves balances unchanged. [TypeORM MySQL driver options](https://typeorm.io/docs/drivers/mysql/)

## Step 1. HTTP scaffold and health test · 8 minutes

- [ ] Add the dependencies and test scripts to the Node 24 package manifest, generate the npm lockfile, and set up `node:test` with `tsx` and Supertest. Add the health test first. It expects `GET /api/health` to return `200` and `{"status":"ok"}`. Run `node --import tsx --test tests/integration/health.test.ts` before adding the route.
- [ ] Implement `createApp({ wallet })` and the health route in `src/app.ts`. Keep the health handler independent of the database. Verify the focused test passes without a database. Wire the local listener once the repository is available in step 2.

## Step 2. Create accounts and read balances · 12 minutes

- [ ] Add HTTP tests for account creation at zero, reading a known UUID, and a `404` for an unknown UUID. Define the account `EntitySchema` with a `CHAR(36)` UUID primary key generated by `crypto.randomUUID()`. Set `synchronize: false`. Create the `accounts` table with TypeORM's `QueryRunner.createTable` in the initial migration. Add `npm run db:migrate` and let `tests/helpers/test-app.ts` apply the same registered migration through `TEST_DATABASE_URL` using `DataSource.runMigrations()`. Run `node --import tsx --test tests/integration/wallet.test.ts` against the missing routes. [TypeORM schema migration API](https://typeorm.io/docs/migrations/api/)
- [ ] Implement `createAccount()` and `getBalance(accountId)` in the service and repository. Mount the wallet router under `/api` and add the JSON error middleware. Wire `src/server.ts` to the wallet and call `listen()` there. Run the focused tests and `npm test`.

## Step 3. Deposit · 10 minutes

- [ ] Add tests showing a deposit of 50 paise is reflected by a balance read. Include malformed JSON, invalid amounts such as `0`, `-1`, `1.5`, and `"50"`, and a deposit that would overflow the balance limit. Cover safe integer boundaries in `tests/unit/money.test.ts`. Check that rejected deposits leave balances intact. Run the focused tests before writing the handler.
- [ ] Add `deposit(accountId, amountPaise)`. Within `DataSource.transaction`, use the transaction manager's repository to fetch the account with `pessimistic_write`, check the balance limit, and save the updated balance. Map missing accounts and balance conflicts separately. Run `npm test` against MySQL.

## Step 4. Transfer and prove the invariant · 15 minutes

- [ ] Write the two required HTTP tests first. With 100 paise at the source and 20 at the destination, transferring 30 returns balances of 70 and 50. Attempting to transfer 101 returns `409 insufficient_funds` and leaves 100 and 20. Re-read both balances in each test. Also check that a missing destination, a self-transfer, and a credit above the balance limit leave existing balances intact. Observe the failures before adding the route.
- [ ] Implement `transfer(fromAccountId, toAccountId, amountPaise)` in `DataSource.transaction`. Get the account repository from the callback's entity manager. Fetch and lock each row with a separate `findOne` call using `pessimistic_write`, in ascending canonical UUID order. Check both accounts exist, check available funds and destination capacity, then save both updated balances before returning. Let an error leave the callback so TypeORM rolls back. Match the response to the original source and destination IDs. [TypeORM transactions](https://typeorm.io/docs/transactions/) · [TypeORM lock options](https://typeorm.io/docs/working-with-entity-manager/find-options/)
- [ ] Run `npm test`. If time permits, add `tests/integration/concurrency.test.ts` for twelve simultaneous 30-paise transfers against a source funded with 100. Assert three successes and final balances of 10 and 90. Leave idempotency keys as the documented next improvement, with request replay and the money write committed in the same transaction. Register the optional transaction history and idempotency migrations when those features are implemented.

## Step 5. Run locally and prepare the Netlify handoff · 15 minutes

- [ ] Document the initial local setup with `npm ci`, `DATABASE_URL` pointing to MySQL 8.4, and `npm run db:migrate`. Verify `npm start` launches the service after setup. Document `npm test` with `TEST_DATABASE_URL` pointing to a dedicated MySQL database. Keep credentials out of tracked files.
- [ ] Add the Netlify function exporting `serverless-http(createApp({ wallet }))`. Configure `/api/*` to rewrite to `/.netlify/functions/api/:splat` with `200` in `netlify.toml`. Verify the function bundle resolves TypeORM and `mysql2`, and test `/api/health` plus the create, deposit, transfer, and balance flow through Netlify Dev with development MySQL. Run the TypeORM migration explicitly against the intended database before a deployed wallet receives requests. Set `DATABASE_URL` in Netlify environment settings with Functions access, use the managed provider's verified TLS settings, and reuse a small TypeORM connection pool per function instance. [Express rewrite](https://docs.netlify.com/build/frameworks/framework-setup-guides/express/) · [Function runtime configuration](https://docs.netlify.com/build/functions/configuration/)
- [ ] In the README, document the startup command, tests, API examples, Netlify steps, and idempotency as the first improvement. Inspect tracked files for secrets and employer code before publishing to a public Git repository. A live URL is optional. Hand the deploy steps to the user.

After each step, record what changed and what passed in `AGENTS.md`, and update this checklist. Update the skill if an implementation decision changes the workflow or a safety invariant.
