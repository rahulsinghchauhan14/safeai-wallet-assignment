# Wallet API

A take-home project for creating wallet accounts, depositing paise, transferring funds, and reading balances. The planned stack is Express 5, TypeScript on Node.js 24, and MySQL 8.4 through TypeORM. The deployment target is Netlify Functions.

The repository contains the file scaffold. The service, tests, and deployment configuration will be added in the implementation stages.

| Path | Purpose |
| --- | --- |
| `src/app.ts`, `src/server.ts` | Shared Express app and local HTTP entry point |
| `src/config/`, `src/shared/` | Environment configuration, money helpers, and HTTP errors |
| `src/modules/wallet/` | Wallet routes, validation, service, and repository |
| `src/infrastructure/database/` | TypeORM setup, entity mapping, and explicit migrations |
| `tests/` | Unit tests, HTTP integration tests, and test helpers |
| `netlify/`, `netlify.toml` | Netlify Function and routing configuration |

The planned local startup command is `npm start` after configuring MySQL and applying the migration.

See the [architecture](docs/architecture.md), [API request examples](docs/api.http), and [implementation plan](docs/superpowers/plans/2026-12-05-wallet-api.md). [AGENTS.md](AGENTS.md) holds the project context and agent instructions.
