# Wallet API project context

## Current state

The user module owns public registration, login, credential validation, and JWT authentication. The wallet module owns protected routes, ownership checks, balance reads, deposits, and transfers. Both modules use the shared account entity in database infrastructure. Wallet requests verify the one-hour JWT and its account UUID before parsing protected request bodies. Deposits and transfers write transaction history. See the README for the current API.

The HTTP authentication checks, request schema tests, and generated MySQL DDL checks pass on Node.js 24. Type checking passes. The full test run reported 11 passes and skipped the live migration and wallet flow because a separate `TEST_DATABASE_URL` was unavailable.

The local `main` branch is initialized. `git remote -v` confirmed that `origin` points to the public submission repository. [wallet-assignment on GitHub](https://github.com/rahulsinghchauhan14/wallet-assignment)

Read the [implementation plan](docs/superpowers/plans/2026-12-05-wallet-api.md) for the API contract, file layout, build order, and acceptance checks. Use the [wallet development skill](skills/wallet-api-development/SKILL.md) for the workflow when implementing, changing, or reviewing the service.

## Project decisions

- The take-home requires account creation, deposits, transfers, and balance reads. A transfer must preserve the sum of both balances and refuse an overdraft. Demonstrate one successful transfer and one refusal through the public API.
- Use Express 5 and TypeScript on Node.js 24. Keep user code under `src/modules/user/`, wallet code under `src/modules/wallet/`, and database setup under `src/infrastructure/database/`. Share one Express app between the local server and a Netlify Function. Use MySQL 8.4 with TypeORM and `mysql2` so function instances share balances.
- Use TypeORM repositories, transactional entity managers, and migration APIs for database access, including test setup. Keep schema changes in explicit migrations with `synchronize: false`.
- Keep money in integer paise throughout. Store it in a MySQL `BIGINT UNSIGNED` column and enforce the JSON-safe upper bound within locked balance writes. The store owns persistence and lock ordering. The service owns the rules. The router owns the HTTP contract.
- The reviewer should be able to run the finished service with one command. Keep the repository free of secrets and employer code. The user will handle the Netlify deployment.

## Keep context current

For every development change, update this file's current state with the milestone, user-visible or architectural change, and verification result. Update the plan's milestone checklist and record any change to the API contract, file layout, storage, or deployment instructions in the same change. Update the skill when the reusable workflow or wallet safeguards change. Keep tool-specific entry points linked to these shared files.
