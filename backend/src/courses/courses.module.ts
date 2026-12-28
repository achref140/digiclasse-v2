import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StorageService } from '../storage/storage.service';
import { UsersModule } from '../users/users.module';
import { CourseFile } from './course-file.entity';
import { Course } from './course.entity';
import {
  FilesController,
  ParentCoursesController,
  StudentCoursesController,
  TeacherCoursesController,
} from './courses.controllers';
import { CoursesService } from './courses.service';

@Module({
  imports: [TypeOrmModule.forFeature([Course, CourseFile]), UsersModule, JwtModule.register({})],
  controllers: [
    TeacherCoursesController,
    StudentCoursesController,
    ParentCoursesController,
    FilesController,
  ],
  providers: [CoursesService, StorageService],
})
export class CoursesModule {}
