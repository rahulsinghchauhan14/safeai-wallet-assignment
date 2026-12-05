# User and wallet modules

- `src/modules/user/` owns registration, login, credential validation, password hashing, and JWT issuance and verification.
- `src/modules/wallet/` owns balance reads, deposits, transfers, and account ownership checks.
- `src/app.ts` mounts public routes before authentication and mounts the wallet router behind JWT verification. Both modules use the account UUID and the TypeORM entity in `src/infrastructure/database/`.

## Wallet storage

The account UUID identifies both the user and their wallet. Each account stores its UUID, normalized unique username and email, salted scrypt password hash, and balance in paise. New accounts require all credentials. An additive migration preserves earlier balances. Legacy accounts without credentials cannot sign in.

Each successful deposit or transfer records one transaction containing its UUID, source account, destination account, amount in paise and creation time. A deposit has a null source. Both account references are foreign keys.

The API checks the bearer token's subject before reading or moving funds. TypeORM locks the affected accounts in UUID order and checks available funds and destination capacity. Balance changes and the history row commit together.
