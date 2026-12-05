import { z } from "zod";

export const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(8).max(128),
});

export const createAccountBodySchema = loginSchema.extend({
  username: z.string().trim().min(1).max(64).toLowerCase(),
});
