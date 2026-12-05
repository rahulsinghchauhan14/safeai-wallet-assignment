import { randomUUID } from "node:crypto";
import { Brackets, type DataSource } from "typeorm";
import { AccountEntity, type AccountRow } from "../../infrastructure/database/account.entity.js";
import { TransactionEntity } from "../../infrastructure/database/transaction.entity.js";
import { balanceToPaise, MAX_BALANCE_PAISE } from "../../shared/money.js";
import { HttpError } from "../../shared/http-errors.js";

const missing = () => new HttpError(404, "account_not_found", "Account not found.");
const view = (row: AccountRow) => ({ accountId: row.id, balancePaise: balanceToPaise(BigInt(row.balancePaise)) });

export class WalletService {
  constructor(private readonly db: DataSource) {}

  async balance(id: string) {
    const account = await this.db.getRepository(AccountEntity).findOneBy({ id });
    if (!account) throw missing();
    return view(account);
  }

  async transactions(accountId: string, search: string, offset: number, limit: number) {
    const query = this.db.getRepository(TransactionEntity).createQueryBuilder("entry")
      .where("(entry.fromAccountId = :accountId OR entry.toAccountId = :accountId)", { accountId });

    switch (search) {
      case "deposit":
        query.andWhere("entry.fromAccountId IS NULL");
        break;
      case "sent":
        query.andWhere("entry.fromAccountId = :accountId");
        break;
      case "received":
        query.andWhere("entry.toAccountId = :accountId AND entry.fromAccountId IS NOT NULL");
        break;
      case "":
        break;
      default: {
        const prefix = search.replace(/[!%_]/g, character => "!" + character) + "%";
        query.andWhere(new Brackets(matches => matches
          .where("entry.id LIKE :prefix ESCAPE '!'")
          .orWhere("entry.fromAccountId LIKE :prefix ESCAPE '!'")
          .orWhere("entry.toAccountId LIKE :prefix ESCAPE '!'")), { prefix });
      }
    }

    const rows = await query.orderBy("entry.createdAt", "DESC").addOrderBy("entry.id", "DESC")
      .skip(offset).take(limit + 1).getMany();
    return {
      transactions: rows.slice(0, limit).map(row => ({
        ...row,
        amountPaise: balanceToPaise(BigInt(row.amountPaise)),
      })),
      hasMore: rows.length > limit,
    };
  }

  async move(from: string | null, to: string, amountPaise: number) {
    if (!Number.isSafeInteger(amountPaise) || amountPaise < 1) {
      throw new HttpError(400, "invalid_amount", "Amount must be positive integer paise.");
    }
    if (from === to) throw new HttpError(400, "same_account", "Choose a different destination.");
    return this.db.transaction(async manager => {
      const accounts = manager.getRepository(AccountEntity);
      const rows = new Map<string, AccountRow>();
      for (const id of (from ? [from, to].sort() : [to])) {
        const row = await accounts.findOne({ where: { id }, lock: { mode: "pessimistic_write" } });
        if (!row) throw missing();
        rows.set(id, row);
      }
      const amount = BigInt(amountPaise);
      const destination = rows.get(to)!;
      const source = from ? rows.get(from)! : null;
      if (source && BigInt(source.balancePaise) < amount) {
        throw new HttpError(409, "insufficient_funds", "Insufficient funds.");
      }
      const credit = BigInt(destination.balancePaise) + amount;
      if (credit > BigInt(MAX_BALANCE_PAISE)) {
        throw new HttpError(409, "balance_limit_exceeded", "Destination balance limit exceeded.");
      }
      if (source) {
        source.balancePaise = (BigInt(source.balancePaise) - amount).toString();
        await accounts.update(source.id, { balancePaise: source.balancePaise });
      }
      destination.balancePaise = credit.toString();
      await accounts.update(to, { balancePaise: destination.balancePaise });
      await manager.getRepository(TransactionEntity).insert({
        id: randomUUID(), fromAccountId: from, toAccountId: to, amountPaise: amount.toString(),
      });
      return { fromAccount: source && view(source), toAccount: view(destination) };
    });
  }
}
