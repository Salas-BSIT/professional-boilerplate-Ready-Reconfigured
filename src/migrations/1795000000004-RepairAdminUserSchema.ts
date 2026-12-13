import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/**
 * Repairs installations where an earlier deployment marked a user-schema
 * migration as complete even though the expected column is absent.
 */
export class RepairAdminUserSchema1795000000004 implements MigrationInterface {
  name = 'RepairAdminUserSchema1795000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('users');
    if (!table) throw new Error('The users table does not exist. Run the initial database migrations first.');

    if (!table.findColumnByName('role')) {
      await queryRunner.addColumn('users', new TableColumn({
        name: 'role', type: 'varchar', length: '20', isNullable: false, default: "'user'",
      }));
    }

    if (!table.findColumnByName('gender')) {
      await queryRunner.addColumn('users', new TableColumn({
        name: 'gender', type: 'varchar', length: '20', isNullable: true,
      }));
    }

    // Re-read schema after additions to avoid relying on stale Table metadata.
    const repaired = await queryRunner.getTable('users');
    if (!repaired?.findColumnByName('age')) {
      await queryRunner.addColumn('users', new TableColumn({
        name: 'age', type: 'int', isNullable: true,
      }));
    }
  }

  public async down(): Promise<void> {
    // Intentionally non-destructive: these columns are required by the app
    // and may have been present before this repair migration.
  }
}
