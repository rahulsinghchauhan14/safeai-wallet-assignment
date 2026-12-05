import { Table } from "typeorm";
import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAccounts1796428800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "accounts",
        engine: "InnoDB",
        columns: [
          { name: "id", type: "char", length: "36", isPrimary: true },
          { name: "balance_paise", type: "bigint", unsigned: true, default: "0" },
        ],
      }),
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("accounts");
  }
}
