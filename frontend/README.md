# Wallet frontend

The React and shadcn/ui client supports account creation, login, deposits, transfers, and searchable transaction history. The interface displays and accepts whole paise.

## Run locally

Use Node.js 24. Start the [wallet backend](../backend/README.md#run-locally), then run these commands from the repository root in another terminal.

```sh
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` to `http://127.0.0.1:3000`. If the API uses another address, set `API_PROXY_TARGET` in `frontend/.env.local`. The React client needs no database credentials or JWT secret.

## Run tests and build

```sh
npm test
npm run build
npm run preview
```

The build checks TypeScript and writes static assets to `dist/`. Preview serves that build locally at `http://localhost:4173` and uses the same API proxy.

## Deploy to production

On Netlify, use the repository root as the base directory. The [root Netlify configuration](../netlify.toml) builds this app, publishes `frontend/dist/`, and routes `/api/*` to the backend function. See the [backend Netlify settings](../backend/README.md#deploy-on-netlify) for the database and JWT secrets.

On another host, run `npm ci --include=dev` and `npm run build` from this folder, then serve `dist/` over HTTPS. Configure the public site to proxy `/api/*` to the [production backend](../backend/README.md#run-on-a-production-server), preserving the `/api` prefix.
