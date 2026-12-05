# Wallet API architecture

The app factory in `src/app.ts` composes the Express middleware and wallet routes. `src/server.ts` starts the local listener. The Netlify adapter loads the same app factory. `src/config/env.ts` supplies runtime configuration to these entry points.

`src/modules/wallet/` owns the wallet contract. Routes and request schemas handle HTTP inputs, the service applies wallet rules, and the repository reads and writes through TypeORM. Shared money helpers validate integer paise. Shared HTTP error handling turns wallet errors into the documented response format.

`src/infrastructure/database/` owns the MySQL data source, entity mapping, and migrations. A transfer locks both accounts in a consistent order and applies both balance changes in the same transaction. Account balances are sufficient for the core API. The transaction history and idempotency migration files reserve space for optional follow-up work.

See the [implementation plan](superpowers/plans/2026-12-05-wallet-api.md) for the contract, milestone order, and verification steps. [API requests](api.http) exercise the planned public routes once implemented.
