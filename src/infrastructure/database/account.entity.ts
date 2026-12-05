import { EntitySchema } from "typeorm";

export interface AccountRow {
  id: string;
  username: string | null;
  email: string | null;
  passwordHash: string | null;
  balancePaise: string;
}

export const AccountEntity = new EntitySchema<AccountRow>({
  name: "Account",
  tableName: "accounts",
  columns: {
    id: { type: "char", length: 36, primary: true },
    username: { type: "varchar", length: 64, unique: true, nullable: true },
    email: { type: "varchar", length: 254, unique: true, nullable: true },
    passwordHash: { name: "password_hash", type: "varchar", length: 161, nullable: true, select: false },
    balancePaise: { name: "balance_paise", type: "bigint", unsigned: true, default: 0 },
  },
});
