import express, { type ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { createUserAuth } from "./modules/user/user.auth.js";
import { createUserRouter } from "./modules/user/user.routes.js";
import type { UserService } from "./modules/user/user.service.js";
import { createWalletRouter } from "./modules/wallet/wallet.routes.js";
import type { WalletService } from "./modules/wallet/wallet.service.js";
import { HttpError } from "./shared/http-errors.js";

interface AppDependencies {
  users: UserService;
  wallet: WalletService;
  jwtSecret: string;
}

export function createApp({ users, wallet, jwtSecret }: AppDependencies) {
  const { issueToken, authenticate } = createUserAuth(jwtSecret);
  const app = express();
  const parseJson = express.json({ limit: "8kb" });

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api", createUserRouter(users, issueToken, parseJson));
  app.use("/api", authenticate, parseJson, createWalletRouter(wallet));
  app.use((_req, _res, next) => next(new HttpError(404, "route_not_found", "Route not found.")));

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    let failure = new HttpError(500, "internal_error", "Request failed.");
    if (error instanceof HttpError) failure = error;
    else if (error instanceof ZodError) {
      failure = new HttpError(400, "invalid_request", "Invalid request fields.");
    } else if (error.status === 400 || error.status === 413) {
      failure = new HttpError(error.status, "invalid_request", "Invalid request body.");
    }
    res.status(failure.status).json({ error: { code: failure.code, message: failure.message } });
  };
  app.use(handleError);
  return app;
}
