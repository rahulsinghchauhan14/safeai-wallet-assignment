import { Table } from "typeorm";
import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAccounts1796428800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    const postgres = queryRunner.connection.options.type === "postgres";
    await queryRunner.createTable(
      new Table({
        name: "accounts",
        engine: postgres ? undefined : "InnoDB",
        columns: [
          { name: "id", type: "char", length: "36", isPrimary: true },
          { name: "balance_paise", type: "bigint", unsigned: !postgres, default: "0" },
        ],
        checks: postgres ? [{
          name: "ck_accounts_balance_paise",
          expression: '"balance_paise" BETWEEN 0 AND 9007199254740991',
        }] : [],
      }),
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("accounts");
  }
}
