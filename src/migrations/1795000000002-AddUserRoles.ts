import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddUserRoles1795000000002 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable('users');
        if (table && !table.findColumnByName('role')) {
            await queryRunner.addColumn('users', new TableColumn({
                name: 'role', type: 'varchar', length: '20', default: "'user'", isNullable: false,
            }));
        }
        // Promote only the known development seed account if it already exists.
        await queryRunner.query("UPDATE users SET role = 'admin' WHERE email = 'admin@example.com'");
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable('users');
        if (table?.findColumnByName('role')) await queryRunner.dropColumn('users', 'role');
    }
}
