import { z } from "zod";
import { accountIdSchema } from "../../shared/account-id.js";
import { MAX_BALANCE_PAISE } from "../../shared/money.js";

const amountPaiseSchema = z.int().min(1).max(MAX_BALANCE_PAISE);

export const accountParamsSchema = z.strictObject({ id: accountIdSchema });
export const depositBodySchema = z.strictObject({ amountPaise: amountPaiseSchema });

export const transferBodySchema = z.strictObject({
  fromAccountId: accountIdSchema,
  toAccountId: accountIdSchema,
  amountPaise: amountPaiseSchema,
});
