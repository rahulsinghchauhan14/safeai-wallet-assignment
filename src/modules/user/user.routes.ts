import { Router, type RequestHandler } from "express";
import { createAccountBodySchema, loginSchema } from "./user.schema.js";
import type { UserService } from "./user.service.js";

export function createUserRouter(
  users: UserService,
  issueToken: (accountId: string) => string,
  parseJson: RequestHandler,
) {
  const router = Router();

  router.post("/accounts", parseJson, async (req, res) => {
    const { username, email, password } = createAccountBodySchema.parse(req.body);
    res.status(201).json(await users.register(username, email, password));
  });

  router.post("/login", parseJson, async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const accountId = await users.login(email, password);
    res.json({ token: issueToken(accountId) });
  });

  return router;
}
