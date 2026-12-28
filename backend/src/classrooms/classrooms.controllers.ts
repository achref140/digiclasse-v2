import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '../common/decorators';
import { uuidPipe } from '../common/uuid';
import { PupilCredentialsDto } from '../users/dto';
import { Role, User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { ClassroomsService } from './classrooms.service';
import { CreateClassroomDto, JoinClassroomDto } from './dto';

@Controller('teacher/classrooms')
@Roles(Role.TEACHER)
export class TeacherClassroomsController {
  constructor(private readonly svc: ClassroomsService) {}

  @Get()
  list(@CurrentUser() t: User) {
    return this.svc.listForTeacher(t.id);
  }

  @Post()
  create(@CurrentUser() t: User, @Body() dto: CreateClassroomDto) {
    return this.svc.create(t, dto);
  }

  @Get(':id')
  detail(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.detail(t.id, id);
  }

  @Delete(':id')
  remove(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.remove(t.id, id);
  }

  @Post(':id/code')
  regenerateCode(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.regenerateCode(t.id, id);
  }

  @Post(':id/students')
  createPupil(
    @CurrentUser() t: User,
    @Param('id', uuidPipe) id: string,
    @Body() dto: PupilCredentialsDto,
  ) {
    return this.svc.createPupil(t.id, id, dto);
  }

  @Delete(':id/members/:studentId')
  removeMember(
    @CurrentUser() t: User,
    @Param('id', uuidPipe) id: string,
    @Param('studentId', uuidPipe) studentId: string,
  ) {
    return this.svc.removeMember(t.id, id, studentId);
  }
}

@Controller('student/classrooms')
@Roles(Role.STUDENT)
export class StudentClassroomsController {
  constructor(private readonly svc: ClassroomsService) {}

  @Get()
  list(@CurrentUser() s: User) {
    return this.svc.listForStudent(s.id);
  }

  @Post('join')
  join(@CurrentUser() s: User, @Body() dto: JoinClassroomDto) {
    return this.svc.join(s.id, dto.code);
  }

  @Delete(':id')
  leave(@CurrentUser() s: User, @Param('id', uuidPipe) id: string) {
    return this.svc.leave(s.id, id);
  }
}

/** Le parent gère les classes de ses enfants (inscription par code, sortie). */
@Controller('parent/children/:childId/classrooms')
@Roles(Role.PARENT)
export class ParentClassroomsController {
  constructor(
    private readonly svc: ClassroomsService,
    private readonly users: UsersService,
  ) {}

  @Get()
  async list(@CurrentUser() p: User, @Param('childId', uuidPipe) childId: string) {
    await this.users.assertParentOf(p.id, childId);
    return this.svc.listForStudent(childId);
  }

  @Post('join')
  async join(
    @CurrentUser() p: User,
    @Param('childId', uuidPipe) childId: string,
    @Body() dto: JoinClassroomDto,
  ) {
    await this.users.assertParentOf(p.id, childId);
    return this.svc.join(childId, dto.code);
  }

  @Delete(':id')
  async leave(
    @CurrentUser() p: User,
    @Param('childId', uuidPipe) childId: string,
    @Param('id', uuidPipe) id: string,
  ) {
    await this.users.assertParentOf(p.id, childId);
    return this.svc.leave(childId, id);
  }
}
