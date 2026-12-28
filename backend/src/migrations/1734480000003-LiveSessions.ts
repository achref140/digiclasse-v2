import { MigrationInterface, QueryRunner } from 'typeorm';

export class LiveSessions1734480000003 implements MigrationInterface {
  name = 'LiveSessions1734480000003';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE "live_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "teacher_id" uuid NOT NULL,
        "title" character varying NOT NULL,
        "description" text NOT NULL DEFAULT '',
        "grade_level" smallint NOT NULL,
        "visibility" character varying NOT NULL,
        "status" character varying NOT NULL DEFAULT 'SCHEDULED',
        "room_name" character varying NOT NULL,
        "scheduled_at" TIMESTAMPTZ,
        "started_at" TIMESTAMPTZ,
        "ended_at" TIMESTAMPTZ,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_live_sessions" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_live_sessions_room" UNIQUE ("room_name"),
        CONSTRAINT "CHK_live_grade" CHECK ("grade_level" BETWEEN 1 AND 6),
        CONSTRAINT "CHK_live_visibility" CHECK ("visibility" IN ('FREE','PREMIUM')),
        CONSTRAINT "CHK_live_status" CHECK ("status" IN ('SCHEDULED','LIVE','ENDED')),
        CONSTRAINT "FK_live_teacher" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await q.query(`CREATE INDEX "IDX_live_teacher" ON "live_sessions" ("teacher_id")`);
    await q.query(`CREATE INDEX "IDX_live_catalog" ON "live_sessions" ("status", "grade_level")`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE "live_sessions"`);
  }
}
