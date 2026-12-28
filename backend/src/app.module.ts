import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health.controller';
import { CourseFile } from './courses/course-file.entity';
import { Course } from './courses/course.entity';
import { CoursesModule } from './courses/courses.module';
import { LiveSession } from './live/live-session.entity';
import { LiveModule } from './live/live.module';
import { ClassroomsModule } from './classrooms/classrooms.module';
import { ClassroomMember } from './classrooms/classroom-member.entity';
import { Classroom } from './classrooms/classroom.entity';
import { InitSchema1734480000000 } from './migrations/1734480000000-InitSchema';
import { Classrooms1734480000001 } from './migrations/1734480000001-Classrooms';
import { Courses1734480000002 } from './migrations/1734480000002-Courses';
import { LiveSessions1734480000003 } from './migrations/1734480000003-LiveSessions';
import { ParentChild } from './users/parent-child.entity';
import { User } from './users/user.entity';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        type: 'postgres' as const,
        host: c.get<string>('DB_HOST', 'localhost'),
        port: Number(c.get('DB_PORT', 5432)),
        username: c.get<string>('DB_USER', 'digiclasse'),
        password: c.get<string>('DB_PASSWORD', 'digiclasse'),
        database: c.get<string>('DB_NAME', 'digiclasse'),
        entities: [User, ParentChild, Classroom, ClassroomMember, Course, CourseFile, LiveSession],
        migrations: [InitSchema1734480000000, Classrooms1734480000001, Courses1734480000002, LiveSessions1734480000003],
        migrationsRun: true, // applique les migrations au démarrage
        synchronize: false, // jamais : le schéma ne change que par migrations
        uuidExtension: 'pgcrypto' as const,
      }),
    }),
    UsersModule,
    AuthModule,
    ClassroomsModule,
    CoursesModule,
    LiveModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
