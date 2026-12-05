import { EntitySchema } from "typeorm";

interface WalletTransaction {
  id: string;
  fromAccountId: string | null;
  toAccountId: string;
  amountPaise: string;
  createdAt: Date;
}

export const TransactionEntity = new EntitySchema<WalletTransaction>({
  name: "WalletTransaction",
  tableName: "transactions",
  columns: {
    id: { type: "char", length: 36, primary: true },
    fromAccountId: { name: "from_account_id", type: "char", length: 36, nullable: true },
    toAccountId: { name: "to_account_id", type: "char", length: 36 },
    amountPaise: { name: "amount_paise", type: "bigint", unsigned: true },
    createdAt: { name: "created_at", type: "timestamp", default: () => "CURRENT_TIMESTAMP" },
  },
  foreignKeys: [
    { target: "Account", columnNames: ["fromAccountId"], referencedColumnNames: ["id"] },
    { target: "Account", columnNames: ["toAccountId"], referencedColumnNames: ["id"] },
  ],
});
