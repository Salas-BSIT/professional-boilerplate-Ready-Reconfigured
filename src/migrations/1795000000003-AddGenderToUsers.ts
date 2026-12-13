import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddGenderToUsers1795000000003 implements MigrationInterface {
  name = 'AddGenderToUsers1795000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('users');
    // Be safe when a deployment has the column already but its migration
    // record is missing (a common cause of migrations getting stuck).
    if (table && !table.findColumnByName('gender')) {
      await queryRunner.addColumn('users', new TableColumn({
        name: 'gender', type: 'varchar', length: '20', isNullable: true,
      }));
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('users');
    if (table?.findColumnByName('gender')) {
      await queryRunner.dropColumn('users', 'gender');
    }
  }
}
