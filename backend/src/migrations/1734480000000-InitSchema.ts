import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1734480000000 implements MigrationInterface {
  name = 'InitSchema1734480000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(
      `CREATE TYPE "user_role" AS ENUM ('TEACHER', 'STUDENT', 'PARENT')`,
    );
    await q.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "role" "user_role" NOT NULL,
        "full_name" character varying NOT NULL,
        "email" character varying,
        "username" character varying,
        "password_hash" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "UQ_users_username" UNIQUE ("username"),
        CONSTRAINT "CHK_users_identifier" CHECK ("email" IS NOT NULL OR "username" IS NOT NULL)
      )
    `);
    await q.query(`
      CREATE TABLE "parent_children" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "parent_id" uuid NOT NULL,
        "child_id" uuid NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_parent_children" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_parent_children_pair" UNIQUE ("parent_id", "child_id"),
        CONSTRAINT "FK_parent_children_parent" FOREIGN KEY ("parent_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_parent_children_child" FOREIGN KEY ("child_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "parent_children"`);
    await q.query(`DROP TABLE "users"`);
    await q.query(`DROP TYPE "user_role"`);
  }
}
