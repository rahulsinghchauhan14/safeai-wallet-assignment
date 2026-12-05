import { z } from "zod";

export const accountIdSchema = z.uuid().transform(id => id.toLowerCase());
