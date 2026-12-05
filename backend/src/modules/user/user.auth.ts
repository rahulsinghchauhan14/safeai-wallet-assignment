import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { accountIdSchema } from "../../shared/account-id.js";
import { HttpError } from "../../shared/http-errors.js";

export function createUserAuth(secret: string) {
  if (Buffer.byteLength(secret) < 32) throw new Error("JWT_SECRET must contain at least 32 bytes.");

  function issueToken(accountId: string) {
    return jwt.sign({}, secret, { subject: accountId, expiresIn: "1h", algorithm: "HS256" });
  }

  const authenticate: RequestHandler = (req, res, next) => {
    const bearer = /^Bearer (\S+)$/i.exec(req.get("authorization") ?? "");
    try {
      const claims = jwt.verify(bearer?.[1] ?? "", secret, { algorithms: ["HS256"] });
      if (typeof claims === "string" || !Number.isSafeInteger(claims.exp)) throw new Error();
      res.locals.accountId = accountIdSchema.parse(claims.sub);
    } catch {
      return next(new HttpError(401, "unauthorized", "A valid bearer token is required."));
    }
    next();
  };

  return { issueToken, authenticate };
}
