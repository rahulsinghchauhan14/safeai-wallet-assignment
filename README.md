# Wallet API

Register with a unique username, unique email, and a password of 8–128 characters. Sign in with email and password to get a one-hour JWT. Amounts are integer paise.

## API

| Method and path | JSON body | Success |
| --- | --- | --- |
| `GET /api/health` | | `200` with `{"status":"ok"}` |
| `POST /api/accounts` | `username`, `email`, `password` | `201` with `accountId` and `balancePaise` |
| `POST /api/login` | `email`, `password` | `200` with `token` |
| `GET /api/accounts/:id/balance` | | `200` with the account balance |
| `POST /api/accounts/:id/deposits` | `amountPaise` | `200` with the updated account balance |
| `POST /api/transfers` | `fromAccountId`, `toAccountId`, `amountPaise` | `200` with both updated account balances |

Send `Authorization: Bearer <token>` with every balance, deposit, and transfer request. Health, registration, and login are public. Protected requests return `401` if the token is missing, invalid, or expired, and `403` if the token belongs to a different account than the account being read, credited by a deposit, or debited by a transfer.

## Run locally

Use Node.js 24 and MySQL 8.4. Run `npm ci`, copy `.env.example` to `.env`, and set `DATABASE_URL` and a random `JWT_SECRET` of at least 32 bytes. Apply the tables with `npm run db:migrate`. Start the API with `npm start` on port 3000.

Run `npm test` and `npm run typecheck`. Set `TEST_DATABASE_URL` to a separate MySQL database to exercise registration, login, transfers and rejected overdrafts. See the [request examples](docs/api.http) and [table design](docs/architecture.md).

The next improvement would be idempotency keys so clients can safely retry deposits and transfers.
