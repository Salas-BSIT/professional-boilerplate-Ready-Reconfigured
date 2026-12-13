import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTasks1795000000001 implements MigrationInterface {
  name = 'CreateTasks1795000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE \`tasks\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`userId\` int NOT NULL,
      \`title\` varchar(150) NOT NULL,
      \`description\` text NULL,
      \`priority\` varchar(20) NOT NULL DEFAULT 'Medium',
      \`status\` varchar(20) NOT NULL DEFAULT 'Pending',
      \`dueDate\` date NULL,
      \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
      \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
      INDEX \`IDX_tasks_user_created\` (\`userId\`, \`createdAt\`),
      PRIMARY KEY (\`id\`),
      CONSTRAINT \`FK_tasks_user\` FOREIGN KEY (\`userId\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE `tasks`');
  }
}
