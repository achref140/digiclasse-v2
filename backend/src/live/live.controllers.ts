import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '../common/decorators';
import { uuidPipe } from '../common/uuid';
import { Role, User } from '../users/user.entity';
import { CreateLiveDto, UpdateLiveDto } from './dto';
import { LiveService } from './live.service';

@Controller('teacher/live')
@Roles(Role.TEACHER)
export class TeacherLiveController {
  constructor(private readonly svc: LiveService) {}

  @Get()
  list(@CurrentUser() t: User) {
    return this.svc.listForTeacher(t.id);
  }

  @Post()
  create(@CurrentUser() t: User, @Body() dto: CreateLiveDto) {
    return this.svc.create(t, dto);
  }

  @Get(':id')
  detail(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.detailForTeacher(t.id, id);
  }

  @Patch(':id')
  update(@CurrentUser() t: User, @Param('id', uuidPipe) id: string, @Body() dto: UpdateLiveDto) {
    return this.svc.update(t.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.remove(t.id, id);
  }

  @Post(':id/start')
  start(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.start(t.id, id);
  }

  @Post(':id/end')
  end(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.end(t.id, id);
  }

  @Post(':id/join')
  join(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.teacherJoin(t, id);
  }
}

@Controller('student/live')
@Roles(Role.STUDENT)
export class StudentLiveController {
  constructor(private readonly svc: LiveService) {}

  @Get()
  list(@CurrentUser() s: User) {
    return this.svc.listForStudent(s.id);
  }

  @Get(':id')
  detail(@CurrentUser() s: User, @Param('id', uuidPipe) id: string) {
    return this.svc.detailForStudent(s, id);
  }

  @Post(':id/join')
  join(@CurrentUser() s: User, @Param('id', uuidPipe) id: string) {
    return this.svc.studentJoin(s, id);
  }
}
