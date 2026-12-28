import { MigrationInterface, QueryRunner } from 'typeorm';

export class Courses1734480000002 implements MigrationInterface {
  name = 'Courses1734480000002';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE "courses" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "teacher_id" uuid NOT NULL,
        "title" character varying NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "grade_level" smallint NOT NULL,
        "subject" character varying NOT NULL,
        "visibility" character varying NOT NULL,
        "status" character varying NOT NULL DEFAULT 'DRAFT',
        "published_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_courses" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_courses_grade" CHECK ("grade_level" BETWEEN 1 AND 6),
        CONSTRAINT "CHK_courses_subject" CHECK ("subject" IN ('ARABIC','FRENCH','MATH','SCIENCE','ENGLISH','OTHER')),
        CONSTRAINT "CHK_courses_visibility" CHECK ("visibility" IN ('FREE','PREMIUM')),
        CONSTRAINT "CHK_courses_status" CHECK ("status" IN ('DRAFT','PUBLISHED')),
        CONSTRAINT "FK_courses_teacher" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await q.query(`CREATE INDEX "IDX_courses_teacher" ON "courses" ("teacher_id")`);
    await q.query(`CREATE INDEX "IDX_courses_catalog" ON "courses" ("status", "grade_level")`);
    await q.query(`
      CREATE TABLE "course_files" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "course_id" uuid NOT NULL,
        "original_name" character varying NOT NULL,
        "storage_key" character varying NOT NULL,
        "mime_type" character varying NOT NULL,
        "size" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_course_files" PRIMARY KEY ("id"),
        CONSTRAINT "FK_course_files_course" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE
      )
    `);
    await q.query(`CREATE INDEX "IDX_course_files_course" ON "course_files" ("course_id")`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "course_files"`);
    await q.query(`DROP TABLE "courses"`);
  }
}
