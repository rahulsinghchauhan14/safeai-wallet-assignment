# Wallet API project context

## Current state

The user module owns public registration, login, credential validation, and JWT authentication. The wallet module owns protected routes, ownership checks, balance reads, deposits, and transfers. Both modules use the shared account entity in database infrastructure. Wallet requests verify the one-hour JWT and its account UUID before parsing protected request bodies. Deposits and transfers write transaction history. See the README for the current API.

The Express API and its migrations live in `backend/`. The React client lives in `frontend/`. Each has its own package files, tests, and README for local setup and production. Use the Git-ignored `backend/.env` for local API credentials.

The client displays balances, transaction amounts, and confirmations in paise. Deposit and transfer forms accept whole paise. The transaction list displays the complete counterparty account ID for sent and received transfers, verified in the browser down to 320px.

Netlify builds the React client and applies pending TypeORM migrations before publishing. The API function reuses a database pool per instance. The app selects PostgreSQL or MySQL from `DATABASE_URL`, with `NETLIFY_DB_URL` as the fallback for the current Netlify database branch.

The Netlify secret scanner excludes only the public `PORT` setting, which configures the standalone Express server.

The backend placeholders for unimplemented helpers, transaction concurrency tests, and idempotency were removed. On Node.js 24, the backend type check, ten backend tests, and two frontend tests passed after cleanup. Two live database tests were skipped. The frontend production build and local Netlify bundling passed after the folder split.

The local `main` branch contains the submission. The `origin` remote points to the GitHub repository. [safeai-wallet-assignment on GitHub](https://github.com/rahulsinghchauhan14/safeai-wallet-assignment)

Read the [implementation plan](docs/superpowers/plans/2026-12-05-wallet-api.md) for the API contract, file layout, build order, and acceptance checks. Use the [wallet development skill](skills/wallet-api-development/SKILL.md) for the workflow when implementing, changing, or reviewing the service.

## Project decisions

- The take-home requires account creation, deposits, transfers, and balance reads. A transfer must preserve the sum of both balances and refuse an overdraft. Demonstrate one successful transfer and one refusal through the public API.
- Use Express 5 and TypeScript on Node.js 24. Keep user code under `backend/src/modules/user/`, wallet code under `backend/src/modules/wallet/`, and database setup under `backend/src/infrastructure/database/`. Share the Express app and a configured database between function instances. Use TypeORM with `pg` for Netlify PostgreSQL and `mysql2` for MySQL 8.4.
- Use TypeORM repositories, transactional entity managers, and migration APIs for database access, including test setup. Keep schema changes in explicit migrations with `synchronize: false`.
- Keep money in integer paise throughout. Use `BIGINT` with checks in PostgreSQL and `BIGINT UNSIGNED` in MySQL. Enforce the JSON-safe upper bound within locked balance writes. The store owns persistence and lock ordering. The service owns the rules. The router owns the HTTP contract.
- The reviewer should be able to run the finished service with one command. Keep the repository free of secrets and employer code. The user will handle the Netlify deployment.

## Keep context current

For every development change, update this file's current state with the milestone, user-visible or architectural change, and verification result. Update the plan's milestone checklist and record any change to the API contract, file layout, storage, or deployment instructions in the same change. Update the skill when the reusable workflow or wallet safeguards change. Keep tool-specific entry points linked to these shared files.
