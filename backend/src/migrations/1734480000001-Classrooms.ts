import { MigrationInterface, QueryRunner } from 'typeorm';

export class Classrooms1734480000001 implements MigrationInterface {
  name = 'Classrooms1734480000001';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "users" ADD "grade_level" smallint`);
    await q.query(
      `ALTER TABLE "users" ADD CONSTRAINT "CHK_users_grade" CHECK ("grade_level" IS NULL OR "grade_level" BETWEEN 1 AND 6)`,
    );
    await q.query(`
      CREATE TABLE "classrooms" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "teacher_id" uuid NOT NULL,
        "name" character varying NOT NULL,
        "grade_level" smallint NOT NULL,
        "invite_code" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_classrooms" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_classrooms_code" UNIQUE ("invite_code"),
        CONSTRAINT "CHK_classrooms_grade" CHECK ("grade_level" BETWEEN 1 AND 6),
        CONSTRAINT "FK_classrooms_teacher" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await q.query(`CREATE INDEX "IDX_classrooms_teacher" ON "classrooms" ("teacher_id")`);
    await q.query(`
      CREATE TABLE "classroom_members" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "classroom_id" uuid NOT NULL,
        "student_id" uuid NOT NULL,
        "joined_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_classroom_members" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_classroom_members_pair" UNIQUE ("classroom_id", "student_id"),
        CONSTRAINT "FK_members_classroom" FOREIGN KEY ("classroom_id") REFERENCES "classrooms"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_members_student" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await q.query(`CREATE INDEX "IDX_members_student" ON "classroom_members" ("student_id")`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "classroom_members"`);
    await q.query(`DROP TABLE "classrooms"`);
    await q.query(`ALTER TABLE "users" DROP CONSTRAINT "CHK_users_grade"`);
    await q.query(`ALTER TABLE "users" DROP COLUMN "grade_level"`);
  }
}
