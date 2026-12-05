---
name: wallet-api-development
description: Plan, implement, or review the Express wallet API, including paise validation, concurrent transfers with TypeORM, and Netlify PostgreSQL deployment.
---

# Wallet API development

Start with [AGENTS.md](../../AGENTS.md) and follow its link to the current implementation plan. An agent that loads skills manually can read this file directly from the repository.

## Change one behavior at a time

1. Read the current milestone and the relevant API or storage contract. Confirm that the user has asked to move from planning into implementation.
2. Add a test at the boundary where the change is observable. Use HTTP tests for request validation and response contracts. Use a real PostgreSQL or MySQL test database for transaction and concurrency guarantees. Observe the test fail for the intended behavior before implementing it.
3. Follow the TypeScript boundaries in [the architecture overview](../../docs/architecture.md). Keep identity, credentials, and JWT authentication in `backend/src/modules/user/`. Keep wallet handlers, ownership checks, and balance rules in `backend/src/modules/wallet/`. Both modules use the account entity in database infrastructure. Compose the routers in the shared Express app.
4. Run the focused test and the affected app's full suite from `backend/` or `frontend/`. Record the results and update the shared project context before moving to the next milestone.

## Review money writes

Keep health, registration, and login public. Verify the JWT signature, expiration, and account UUID before parsing protected request bodies. Check the token subject against the account being read, credited by a deposit, or debited by a transfer. Write one history row in the same transaction as the balance updates.

- Use TypeORM `EntitySchema`, repositories, and schema migration methods for database operations, including test setup. Keep `synchronize: false`. Keep generated DDL checks and live migration tests aligned across PostgreSQL and MySQL when changing the schema.
- Parse credentials in `user.schema.ts` and wallet requests in `wallet.schema.ts` before calling their services. Use the shared account ID schema to normalize UUIDs for equality and lock ordering.
- Validate paise as a positive safe integer. Use exact integer arithmetic on `BIGINT` values and range-check balances before converting them to JSON numbers.
- Use the entity manager provided by `DataSource.transaction` for every read and write in a balance mutation. Acquire account locks sequentially by canonical ID with TypeORM's `pessimistic_write` mode. Check existence, available funds, and the destination limit under the locks. Commit the debit and credit together and roll back on failure.
- A refusal must leave both balances unchanged. Concurrent transfer tests should assert the number of successes and the final balance of each account. Use an isolated test database even when a deployment database is configured.
- Scope transaction history to the authenticated account as source or destination before applying search and pagination. Display paise in the React client and validate wallet form inputs as positive safe integers before sending them to the API.
- Run pending TypeORM migrations during the Netlify build against the deploy context's database. Keep the PostgreSQL advisory lock and migration journal writes in the same transaction. Test the public Netlify rewrite as well as Express when changing route prefixes. Keep database credentials in Netlify's environment settings.
