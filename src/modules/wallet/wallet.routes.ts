import { Router, type ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../../shared/http-errors.js";
import { accountParamsSchema, depositBodySchema, transferBodySchema } from "./wallet.schema.js";
import type { WalletService } from "./wallet.service.js";

function requireOwner(accountId: string, authenticatedAccountId: string) {
  if (accountId !== authenticatedAccountId) {
    throw new HttpError(403, "forbidden", "Account access denied.");
  }
}

const handleWalletValidation: ErrorRequestHandler = (error, _req, _res, next) => {
  if (error instanceof ZodError && error.issues.some(issue => issue.path[0] === "amountPaise")) {
    return next(new HttpError(400, "invalid_amount", "Invalid request fields."));
  }
  next(error);
};

export function createWalletRouter(wallet: WalletService) {
  const router = Router();

  router.get("/accounts/:id/balance", async (req, res) => {
    const { id } = accountParamsSchema.parse(req.params);
    requireOwner(id, res.locals.accountId);
    res.json(await wallet.balance(id));
  });

  router.post("/accounts/:id/deposits", async (req, res) => {
    const { id } = accountParamsSchema.parse(req.params);
    requireOwner(id, res.locals.accountId);
    const { amountPaise } = depositBodySchema.parse(req.body);
    res.json((await wallet.move(null, id, amountPaise)).toAccount);
  });

  router.post("/transfers", async (req, res) => {
    const body = transferBodySchema.parse(req.body);
    requireOwner(body.fromAccountId, res.locals.accountId);
    res.json(await wallet.move(body.fromAccountId, body.toAccountId, body.amountPaise));
  });

  router.use(handleWalletValidation);
  return router;
}
