import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { unlink } from 'fs/promises';
import { extname } from 'path';
import { DataSource, Repository } from 'typeorm';
import { StorageService } from '../storage/storage.service';
import { Role, User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { CourseFile } from './course-file.entity';
import { Course, CourseStatus, Visibility } from './course.entity';
import { CreateCourseDto, UpdateCourseDto } from './dto';

const fileView = (f: CourseFile) => ({
  id: f.id,
  name: f.originalName,
  mimeType: f.mimeType,
  size: f.size,
});

const view = (c: Course) => ({
  id: c.id,
  title: c.title,
  description: c.description,
  gradeLevel: c.gradeLevel,
  subject: c.subject,
  visibility: c.visibility,
  status: c.status,
  publishedAt: c.publishedAt,
  updatedAt: c.updatedAt,
  fileCount: c.fileCount ?? c.files?.length ?? 0,
  teacherName: c.teacher?.fullName,
  files: c.files?.map(fileView),
});

@Injectable()
export class CoursesService {
  private readonly log = new Logger('Courses');
  private readonly fileSecret: string;

  constructor(
    @InjectRepository(Course) private readonly courses: Repository<Course>,
    @InjectRepository(CourseFile) private readonly files: Repository<CourseFile>,
    private readonly users: UsersService,
    private readonly storage: StorageService,
    private readonly jwt: JwtService,
    private readonly dataSource: DataSource,
    cfg: ConfigService,
  ) {
    // Secret distinct : un lien de fichier ne peut jamais servir de jeton de connexion.
    this.fileSecret = `${cfg.getOrThrow<string>('JWT_SECRET')}:file`;
  }

  // ---------- enseignant ----------

  async create(teacher: User, dto: CreateCourseDto) {
    const c = await this.courses.save({
      teacherId: teacher.id,
      title: dto.title,
      description: dto.description ?? '',
      gradeLevel: dto.gradeLevel,
      subject: dto.subject,
      visibility: dto.visibility,
      status: CourseStatus.DRAFT,
      publishedAt: null,
    });
    return view(c);
  }

  async listForTeacher(teacherId: string) {
    const rows = await this.courses
      .createQueryBuilder('c')
      .loadRelationCountAndMap('c.fileCount', 'c.files')
      .where('c.teacherId = :teacherId', { teacherId })
      .orderBy('c.updatedAt', 'DESC')
      .getMany();
    return rows.map(view);
  }

  private async getOwned(teacherId: string, id: string): Promise<Course> {
    const c = await this.courses.findOne({ where: { id, teacherId } });
    if (!c) throw new NotFoundException({ code: 'NOT_FOUND' });
    return c;
  }

  async detailForTeacher(teacherId: string, id: string) {
    const c = await this.courses.findOne({
      where: { id, teacherId },
      relations: { files: true },
      order: { files: { createdAt: 'ASC' } },
    });
    if (!c) throw new NotFoundException({ code: 'NOT_FOUND' });
    return view(c);
  }

  async update(teacherId: string, id: string, dto: UpdateCourseDto) {
    const c = await this.getOwned(teacherId, id);
    Object.assign(c, dto);
    await this.courses.save(c);
    return this.detailForTeacher(teacherId, id);
  }

  async remove(teacherId: string, id: string) {
    await this.getOwned(teacherId, id);
    const files = await this.files.find({ where: { courseId: id } });
    await this.courses.delete(id);
    for (const f of files) {
      await this.storage.remove(f.storageKey).catch((e) => this.log.warn(`Suppression ${f.storageKey} : ${e}`));
    }
    return { ok: true };
  }

  /** Un cours sans fichier ne peut pas être publié. */
  async publish(teacherId: string, id: string) {
    const c = await this.getOwned(teacherId, id);
    if ((await this.files.count({ where: { courseId: id } })) === 0) {
      throw new BadRequestException({ code: 'NO_FILES' });
    }
    await this.courses.update(id, { status: CourseStatus.PUBLISHED, publishedAt: c.publishedAt ?? new Date() });
    return this.detailForTeacher(teacherId, id);
  }

  async unpublish(teacherId: string, id: string) {
    await this.getOwned(teacherId, id);
    await this.courses.update(id, { status: CourseStatus.DRAFT });
    return this.detailForTeacher(teacherId, id);
  }

  async addFile(teacherId: string, courseId: string, file: Express.Multer.File) {
    const discard = () => unlink(file.path).catch(() => undefined);
    try {
      await this.getOwned(teacherId, courseId);
    } catch (e) {
      await discard();
      throw e;
    }
    // multer lit les noms en latin1 : on récupère l'UTF-8 (noms arabes, accents).
    const name = Buffer.from(file.originalname, 'latin1').toString('utf8').slice(0, 200);
    const ext = extname(name).toLowerCase().replace(/[^a-z0-9.]/g, '').slice(0, 10);
    const key = `${courseId}/${randomUUID()}${ext}`;
    try {
      await this.storage.save(file.path, key, file.mimetype);
    } catch (e) {
      await discard();
      throw e;
    }
    const row = await this.files.save({
      courseId,
      originalName: name,
      storageKey: key,
      mimeType: file.mimetype,
      size: file.size,
    });
    return fileView(row);
  }

  async removeFile(teacherId: string, courseId: string, fileId: string) {
    const c = await this.getOwned(teacherId, courseId);
    const f = await this.files.findOne({ where: { id: fileId, courseId } });
    if (!f) throw new NotFoundException({ code: 'NOT_FOUND' });
    await this.files.delete(f.id);
    await this.storage.remove(f.storageKey).catch((e) => this.log.warn(`Suppression ${f.storageKey} : ${e}`));
    // Plus aucun fichier : le cours repasse en brouillon.
    if (c.status === CourseStatus.PUBLISHED && (await this.files.count({ where: { courseId } })) === 0) {
      await this.courses.update(courseId, { status: CourseStatus.DRAFT });
    }
    return { ok: true };
  }

  // ---------- élève ----------

  private async teacherIdsOf(studentId: string): Promise<string[]> {
    const rows: { teacher_id: string }[] = await this.dataSource.query(
      `SELECT DISTINCT c.teacher_id FROM classroom_members m
       JOIN classrooms c ON c.id = m.classroom_id WHERE m.student_id = $1`,
      [studentId],
    );
    return rows.map((r) => r.teacher_id);
  }

  /** Même niveau + publié + (gratuit, ou premium d'un enseignant chez qui l'élève est inscrit). */
  private async studentCanSee(student: User, course: Course): Promise<boolean> {
    if (course.status !== CourseStatus.PUBLISHED || student.gradeLevel !== course.gradeLevel) return false;
    if (course.visibility === Visibility.FREE) return true;
    return (await this.teacherIdsOf(student.id)).includes(course.teacherId);
  }

  async listForStudent(studentId: string) {
    const student = await this.users.findById(studentId);
    if (!student || student.gradeLevel == null) return [];
    const ids = await this.teacherIdsOf(studentId);
    const qb = this.courses
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.teacher', 't')
      .loadRelationCountAndMap('c.fileCount', 'c.files')
      .where('c.status = :s', { s: CourseStatus.PUBLISHED })
      .andWhere('c.gradeLevel = :g', { g: student.gradeLevel });
    if (ids.length) {
      qb.andWhere('(c.visibility = :free OR c.teacherId IN (:...ids))', { free: Visibility.FREE, ids });
    } else {
      qb.andWhere('c.visibility = :free', { free: Visibility.FREE });
    }
    const rows = await qb.orderBy('c.publishedAt', 'DESC').getMany();
    return rows.map(view);
  }

  async detailForStudent(student: User, id: string) {
    const c = await this.courses.findOne({
      where: { id },
      relations: { teacher: true, files: true },
      order: { files: { createdAt: 'ASC' } },
    });
    if (!c || !(await this.studentCanSee(student, c))) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
    return view(c);
  }

  // ---------- fichiers ----------

  /** Lien temporaire (30 min) : <video>, <img> et <a> ne peuvent pas envoyer d'en-tête Authorization. */
  async linkFor(user: User, fileId: string) {
    const f = await this.files.findOne({ where: { id: fileId }, relations: { course: true } });
    let ok = false;
    if (f) {
      if (user.role === Role.TEACHER) ok = f.course.teacherId === user.id;
      else if (user.role === Role.STUDENT) ok = await this.studentCanSee(user, f.course);
    }
    if (!f || !ok) throw new NotFoundException({ code: 'NOT_FOUND' });
    const t = await this.jwt.signAsync({ fid: f.id }, { secret: this.fileSecret, expiresIn: '30m' });
    return { url: `/files/${f.id}/content?t=${t}` };
  }

  async resolveFile(fileId: string, token: string | undefined): Promise<CourseFile> {
    try {
      const p = await this.jwt.verifyAsync<{ fid?: string }>(token ?? '', { secret: this.fileSecret });
      if (p.fid !== fileId) throw new Error('mismatch');
    } catch {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
    const f = await this.files.findOne({ where: { id: fileId } });
    if (!f) throw new NotFoundException({ code: 'NOT_FOUND' });
    return f;
  }

  download(f: CourseFile, inline: boolean) {
    return this.storage.download(f.storageKey, f.originalName, f.mimeType, inline);
  }
}
