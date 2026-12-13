import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailVerificationFields1795000000000 implements MigrationInterface {
    name = 'AddEmailVerificationFields1795000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`isVerified\` tinyint NOT NULL DEFAULT 0`);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`verificationToken\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`verificationTokenExpiry\` datetime NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`resetPasswordToken\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`resetPasswordExpiry\` datetime NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_verificationToken\` ON \`users\` (\`verificationToken\`)`);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_resetPasswordToken\` ON \`users\` (\`resetPasswordToken\`)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_resetPasswordToken\` ON \`users\``);
        await queryRunner.query(`DROP INDEX \`IDX_verificationToken\` ON \`users\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`resetPasswordExpiry\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`resetPasswordToken\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`verificationTokenExpiry\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`verificationToken\``);
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`isVerified\``);
    }
}
