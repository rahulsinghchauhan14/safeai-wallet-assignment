# Wallet

| App | What it runs | Setup |
| --- | --- | --- |
| `backend/` | Express API, TypeORM migrations, and the Netlify API function | [Backend README](backend/README.md) |
| `frontend/` | React and shadcn/ui client | [Frontend README](frontend/README.md) |

Use Node.js 24. Configure `backend/.env` and [generate a JWT secret](backend/README.md#generate-a-jwt-secret), then run the apps in separate terminals from the repository root.

**Backend**

```sh
cd backend
npm i
npm run db:migrate
npm start
```

**Frontend**

```sh
cd frontend
npm i
npm run dev
```

Open `http://localhost:5173`. The local API health check is at `http://localhost:3000/api/health`.

For a combined Netlify deployment, use the repository root as the base directory. The [Netlify configuration](netlify.toml) builds both apps, runs pending migrations, and publishes the frontend with the API on the same origin. See the [backend environment settings](backend/README.md#deploy-on-netlify).

[API request examples](docs/api.http) · [Architecture](docs/architecture.md)
