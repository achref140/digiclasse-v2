import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { CurrentUser, Public, Roles } from '../common/decorators';
import { uuidPipe } from '../common/uuid';
import { Role, User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { CoursesService } from './courses.service';
import { CreateCourseDto, UpdateCourseDto } from './dto';
import { isInline, uploadOptions } from './upload';

@Controller('teacher/courses')
@Roles(Role.TEACHER)
export class TeacherCoursesController {
  constructor(private readonly svc: CoursesService) {}

  @Get()
  list(@CurrentUser() t: User) {
    return this.svc.listForTeacher(t.id);
  }

  @Post()
  create(@CurrentUser() t: User, @Body() dto: CreateCourseDto) {
    return this.svc.create(t, dto);
  }

  @Get(':id')
  detail(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.detailForTeacher(t.id, id);
  }

  @Patch(':id')
  update(@CurrentUser() t: User, @Param('id', uuidPipe) id: string, @Body() dto: UpdateCourseDto) {
    return this.svc.update(t.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.remove(t.id, id);
  }

  @Post(':id/publish')
  publish(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.publish(t.id, id);
  }

  @Post(':id/unpublish')
  unpublish(@CurrentUser() t: User, @Param('id', uuidPipe) id: string) {
    return this.svc.unpublish(t.id, id);
  }

  @Post(':id/files')
  @UseInterceptors(FileInterceptor('file', uploadOptions))
  addFile(
    @CurrentUser() t: User,
    @Param('id', uuidPipe) id: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException({ code: 'VALIDATION', fields: ['file'] });
    return this.svc.addFile(t.id, id, file);
  }

  @Delete(':id/files/:fileId')
  removeFile(
    @CurrentUser() t: User,
    @Param('id', uuidPipe) id: string,
    @Param('fileId', uuidPipe) fileId: string,
  ) {
    return this.svc.removeFile(t.id, id, fileId);
  }
}

@Controller('student/courses')
@Roles(Role.STUDENT)
export class StudentCoursesController {
  constructor(private readonly svc: CoursesService) {}

  @Get()
  list(@CurrentUser() s: User) {
    return this.svc.listForStudent(s.id);
  }

  @Get(':id')
  detail(@CurrentUser() s: User, @Param('id', uuidPipe) id: string) {
    return this.svc.detailForStudent(s, id);
  }
}

/** Le parent voit la liste des cours accessibles à chacun de ses enfants. */
@Controller('parent/children/:childId/courses')
@Roles(Role.PARENT)
export class ParentCoursesController {
  constructor(
    private readonly svc: CoursesService,
    private readonly users: UsersService,
  ) {}

  @Get()
  async list(@CurrentUser() p: User, @Param('childId', uuidPipe) childId: string) {
    await this.users.assertParentOf(p.id, childId);
    return this.svc.listForStudent(childId);
  }
}

@Controller('files')
export class FilesController {
  constructor(private readonly svc: CoursesService) {}

  @Get(':id/link')
  @Roles(Role.TEACHER, Role.STUDENT)
  link(@CurrentUser() u: User, @Param('id', uuidPipe) id: string) {
    return this.svc.linkFor(u, id);
  }

  /** Public : protégé par le jeton temporaire `t` obtenu via /link. */
  @Public()
  @Get(':id/content')
  async content(
    @Param('id', uuidPipe) id: string,
    @Query('t') token: string | undefined,
    @Res() res: Response,
  ) {
    const f = await this.svc.resolveFile(id, token);
    const inline = isInline(f.mimeType);
    const d = await this.svc.download(f, inline);
    if (d.kind === 'redirect') return res.redirect(d.url);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.originalName)}`,
    );
    res.type(f.mimeType);
    res.sendFile(d.path, (err) => {
      if (err && !res.headersSent) res.status(404).json({ code: 'NOT_FOUND' });
    });
  }
}
