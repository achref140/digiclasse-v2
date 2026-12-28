import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { ClassroomMember } from './classroom-member.entity';
import { Classroom } from './classroom.entity';
import {
  ParentClassroomsController,
  StudentClassroomsController,
  TeacherClassroomsController,
} from './classrooms.controllers';
import { ClassroomsService } from './classrooms.service';

@Module({
  imports: [TypeOrmModule.forFeature([Classroom, ClassroomMember]), UsersModule],
  controllers: [
    TeacherClassroomsController,
    StudentClassroomsController,
    ParentClassroomsController,
  ],
  providers: [ClassroomsService],
})
export class ClassroomsModule {}
