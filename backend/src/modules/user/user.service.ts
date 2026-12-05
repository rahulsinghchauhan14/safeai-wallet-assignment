import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { DataSource } from "typeorm";
import { AccountEntity } from "../../infrastructure/database/account.entity.js";
import { HttpError } from "../../shared/http-errors.js";

const deriveKey = promisify(scrypt);

export class UserService {
  constructor(private readonly db: DataSource) {}

  async register(username: string, email: string, password: string) {
    const salt = randomBytes(16).toString("hex");
    const key = await deriveKey(password, salt, 64) as Buffer;
    const id = randomUUID();
    try {
      await this.db.getRepository(AccountEntity).insert({
        id, username, email, passwordHash: salt + ":" + key.toString("hex"),
      });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "ER_DUP_ENTRY" || code === "23505") {
        throw new HttpError(409, "account_exists", "Username or email already registered.");
      }
      throw error;
    }
    return { accountId: id, balancePaise: 0 };
  }

  async login(email: string, password: string) {
    const account = await this.db.getRepository(AccountEntity).findOne({
      where: { email }, select: { id: true, passwordHash: true },
    });
    const [salt, hash] = account?.passwordHash?.split(":") ?? ["0".repeat(32), "0".repeat(128)];
    const key = await deriveKey(password, salt, 64) as Buffer;
    if (!timingSafeEqual(key, Buffer.from(hash, "hex")) || !account?.passwordHash) {
      throw new HttpError(401, "invalid_credentials", "Invalid email or password.");
    }
    return account.id;
  }
}
