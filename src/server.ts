import { createApp } from "./app.js";
import { createDataSource } from "./infrastructure/database/database.js";
import { UserService } from "./modules/user/user.service.js";
import { WalletService } from "./modules/wallet/wallet.service.js";

const { DATABASE_URL, JWT_SECRET, PORT = "3000" } = process.env;
if (!DATABASE_URL || !JWT_SECRET) throw new Error("Set DATABASE_URL and JWT_SECRET.");
const db = createDataSource(DATABASE_URL);
const app = createApp({ users: new UserService(db), wallet: new WalletService(db), jwtSecret: JWT_SECRET });
await db.initialize();
app.listen(Number(PORT), () => console.log("Wallet API listening on port " + PORT));
