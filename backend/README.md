# Wallet backend

The Express API handles registration, JWT login, balances, deposits, transfers, and searchable transaction history. All API amounts are integer paise.

## Run locally

Use Node.js 24 and a PostgreSQL or MySQL 8.4 database. From the repository root, enter `backend/` and install dependencies.

```sh
cd backend
npm ci
```

Copy `.env.example` to `.env` in this folder. Set `DATABASE_URL` to your PostgreSQL or MySQL connection URL and `JWT_SECRET` to a random secret of at least 32 bytes. Set `PORT` to override the default of 3000.

```sh
npm run db:migrate
npm start
```

Check `http://localhost:3000/api/health`. See the [HTTP request examples](../docs/api.http) for registration, login, and wallet requests.

## Generate a JWT secret

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set `JWT_SECRET` to the printed value in `backend/.env` for local development or in your hosting environment for production.

## Run tests

```sh
npm run typecheck
npm test
```

Set `TEST_DATABASE_URL` in `backend/.env` to a separate database to run the migration and wallet integration tests.

## Run on a production server

Set `DATABASE_URL`, `JWT_SECRET`, and, if needed, `PORT` in the hosting environment. Use the provider's full database URL, including its TLS settings. Run from the backend directory.

```sh
npm ci --include=dev
npm run db:migrate
npm start
```

Run `npm start` as the persistent service behind HTTPS. If you host the frontend separately, route `/api/*` from the frontend's public origin to this service and preserve the `/api` prefix.

## Deploy on Netlify

Use the repository root as the Netlify base directory. The [root Netlify configuration](../netlify.toml) installs both apps, builds the frontend, and runs TypeORM migrations before publishing. The function in `backend/netlify/functions/` serves `/api/*`.

Set these secrets under **Project configuration → Environment variables**.

| Variable | Value | Scope |
| --- | --- | --- |
| `DATABASE_URL` | Full PostgreSQL connection URL, including TLS settings | Builds and Functions |
| `JWT_SECRET` | A random secret of at least 32 bytes | Functions |

Set a manually supplied URL only in the deploy context for that database. With Netlify Database, leaving `DATABASE_URL` empty lets the app use the platform's `NETLIFY_DB_URL` for the current branch. After deployment, check `/api/health`. [Netlify database drivers](https://docs.netlify.com/build/data-and-storage/netlify-database/tooling/) · [Environment variable scopes](https://docs.netlify.com/build/environment-variables/overview/)

`PORT` configures the standalone Express server. The Netlify build exempts that public variable from Secrets Controller scanning. [Netlify secret scanning settings](https://docs.netlify.com/build/environment-variables/secrets-controller/#configure-secret-scanning)

## API

| Method and path | JSON body | Success |
| --- | --- | --- |
| `GET /api/health` | | `200` with `{"status":"ok"}` |
| `POST /api/accounts` | `username`, `email`, `password` | `201` with `accountId` and `balancePaise` |
| `POST /api/login` | `email`, `password` | `200` with `token` |
| `GET /api/accounts/:id/balance` | | `200` with the account balance |
| `POST /api/accounts/:id/deposits` | `amountPaise` | `200` with the updated account balance |
| `POST /api/transfers` | `fromAccountId`, `toAccountId`, `amountPaise` | `200` with both updated account balances |
| `GET /api/accounts/:id/transactions` | Optional query parameters `q` and `page` | `200` with `transactions` and `hasMore` |

Account registration requires a unique username, unique email, and a password of 8–128 characters. Login tokens expire after one hour. Send `Authorization: Bearer <token>` with each balance, deposit, transfer, and history request. Protected requests return `401` for a missing, invalid, or expired token and `403` if the token belongs to a different account than the requested account or transfer source.

History returns ten records per page, newest first. Search by transaction or account ID prefix, or by `deposit`, `sent`, or `received`.
