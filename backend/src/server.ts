import { createApp } from "./app.js";
import { readDatabaseUrl } from "./config/env.js";
import { createDataSource } from "./infrastructure/database/database.js";
import { UserService } from "./modules/user/user.service.js";
import { WalletService } from "./modules/wallet/wallet.service.js";

const { JWT_SECRET, PORT = "3000" } = process.env;
if (!JWT_SECRET) throw new Error("Set JWT_SECRET.");
const db = createDataSource(readDatabaseUrl());
const app = createApp({ users: new UserService(db), wallet: new WalletService(db), jwtSecret: JWT_SECRET });
await db.initialize();
app.listen(Number(PORT), () => console.log("Wallet API listening on port " + PORT));
