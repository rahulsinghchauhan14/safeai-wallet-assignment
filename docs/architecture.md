# User and wallet modules

- `backend/src/modules/user/` owns registration, login, credential validation, password hashing, and JWT issuance and verification.
- `backend/src/modules/wallet/` owns balance reads, deposits, transfers, and account ownership checks.
- `backend/src/app.ts` mounts public routes before authentication and mounts the wallet router behind JWT verification. Both modules use the account UUID and the TypeORM entity in `backend/src/infrastructure/database/`.

## Wallet storage

TypeORM selects PostgreSQL or MySQL from the connection URL. PostgreSQL uses signed `BIGINT` with check constraints for paise and MySQL uses `BIGINT UNSIGNED`. Both drivers return monetary values as strings for exact arithmetic. PostgreSQL deployment migrations hold a transaction-scoped advisory lock while applying schema changes and recording them in TypeORM's migration journal.

The account UUID identifies both the user and their wallet. Each account stores its UUID, normalized unique username and email, salted scrypt password hash, and balance in paise. New accounts require all credentials. An additive migration preserves earlier balances. Legacy accounts without credentials cannot sign in.

Each successful deposit or transfer records one transaction containing its UUID, source account, destination account, amount in paise and creation time. A deposit has a null source. Both account references are foreign keys.

The API checks the bearer token's subject before reading or moving funds. TypeORM locks the affected accounts in UUID order and checks available funds and destination capacity. Balance changes and the history row commit together. History queries match the signed-in account against the source and destination before applying search and pagination.

## React client

`frontend/` contains the Vite and React client. It uses shadcn/ui components for account access, wallet actions, and transaction history. The client displays and accepts whole paise and sends the bearer token to relative `/api` paths. Search and pagination go through the history endpoint so results cover the account's full ledger.

Netlify publishes `frontend/dist/` and sends `/api/*` to the function in `backend/netlify/functions/`. Each warm function instance reuses its TypeORM pool. The root build installs both packages and runs pending migrations against the deploy context's database before publishing.
