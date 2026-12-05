import { z } from "zod";
import { accountIdSchema } from "../../shared/account-id.js";
import { MAX_BALANCE_PAISE } from "../../shared/money.js";

const amountPaiseSchema = z.int().min(1).max(MAX_BALANCE_PAISE);

export const accountParamsSchema = z.strictObject({ id: accountIdSchema });
export const depositBodySchema = z.strictObject({ amountPaise: amountPaiseSchema });

export const transactionPageSize = 10;
export const transactionQuerySchema = z.strictObject({
  q: z.string().trim().toLowerCase().max(80).default(""),
  page: z.string().regex(/^[1-9]\d*$/).transform(Number)
    .pipe(z.int().max(Math.floor(Number.MAX_SAFE_INTEGER / transactionPageSize)))
    .optional().transform(page => page ?? 1),
});

export const transferBodySchema = z.strictObject({
  fromAccountId: accountIdSchema,
  toAccountId: accountIdSchema,
  amountPaise: amountPaiseSchema,
});
