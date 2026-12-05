import { Table, TableColumn, TableIndex, type MigrationInterface, type QueryRunner } from "typeorm";

export class CreateTransactions1796428801000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    for (const [name, length] of [["username", "64"], ["email", "254"], ["password_hash", "161"]]) {
      if (!(await runner.hasColumn("accounts", name))) {
        await runner.addColumn("accounts", new TableColumn({ name, type: "varchar", length, isNullable: true }));
      }
    }
    for (const column of ["username", "email"]) {
      const name = "uq_accounts_" + column;
      const table = await runner.getTable("accounts");
      if (!table?.indices.some(index => index.name === name)) {
        await runner.createIndex("accounts", new TableIndex({ name, columnNames: [column], isUnique: true }));
      }
    }
    await runner.createTable(new Table({
      name: "transactions",
      engine: "InnoDB",
      columns: [
        { name: "id", type: "char", length: "36", isPrimary: true },
        { name: "from_account_id", type: "char", length: "36", isNullable: true },
        { name: "to_account_id", type: "char", length: "36" },
        { name: "amount_paise", type: "bigint", unsigned: true },
        { name: "created_at", type: "timestamp", default: "CURRENT_TIMESTAMP" },
      ],
      foreignKeys: ["from_account_id", "to_account_id"].map(column => ({
        columnNames: [column], referencedTableName: "accounts", referencedColumnNames: ["id"],
      })),
    }), true);
  }

  async down(runner: QueryRunner): Promise<void> {
    await runner.dropTable("transactions");
    for (const column of ["username", "email", "password_hash"]) await runner.dropColumn("accounts", column);
  }
}
