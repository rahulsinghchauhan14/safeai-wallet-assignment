import serverless from "serverless-http";
import { createApp } from "../../src/app.js";
import { readDatabaseUrl } from "../../src/config/env.js";
import { createDataSource } from "../../src/infrastructure/database/database.js";
import { UserService } from "../../src/modules/user/user.service.js";
import { WalletService } from "../../src/modules/wallet/wallet.service.js";

let ready: Promise<ReturnType<typeof serverless>> | undefined;

async function initialize() {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) throw new Error("Set JWT_SECRET.");

  const db = createDataSource(readDatabaseUrl());
  const app = createApp({ users: new UserService(db), wallet: new WalletService(db), jwtSecret });
  const handleRequest = serverless(app);
  await db.initialize();
  return handleRequest;
}

export async function handler(event: { path: string; requestPath?: string }, context: object) {
  ready ??= initialize().catch(error => {
    ready = undefined;
    throw error;
  });

  let handleRequest;
  try {
    handleRequest = await ready;
  } catch (error) {
    const details = error as { code?: string; name?: string };
    console.error("Wallet API initialization failed.", details?.code ?? details?.name);
    return {
      statusCode: 503,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ error: { code: "service_unavailable", message: "Wallet API is temporarily unavailable." } }),
    };
  }

  const path = (event.requestPath ?? event.path).replace(/^\/\.netlify\/functions\/api(?=\/|$)/, "/api");
  return handleRequest({ ...event, path, requestPath: path }, context);
}
