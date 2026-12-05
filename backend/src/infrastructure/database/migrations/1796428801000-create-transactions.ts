import { Table, TableColumn, TableIndex, type MigrationInterface, type QueryRunner } from "typeorm";

export class CreateTransactions1796428801000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    const postgres = runner.connection.options.type === "postgres";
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
      engine: postgres ? undefined : "InnoDB",
      columns: [
        { name: "id", type: "char", length: "36", isPrimary: true },
        { name: "from_account_id", type: "char", length: "36", isNullable: true },
        { name: "to_account_id", type: "char", length: "36" },
        { name: "amount_paise", type: "bigint", unsigned: !postgres },
        { name: "created_at", type: "timestamp", default: "CURRENT_TIMESTAMP" },
      ],
      checks: postgres ? [{
        name: "ck_transactions_amount_paise",
        expression: '"amount_paise" BETWEEN 1 AND 9007199254740991',
      }] : [],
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
