import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { Visibility } from '../courses/course.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { CreateLiveDto, UpdateLiveDto } from './dto';
import { JitsiService } from './jitsi.service';
import { LiveSession, LiveStatus } from './live-session.entity';

/** Jamais de roomName ici : il n'est donné que via un jeton d'accès. */
const view = (s: LiveSession) => ({
  id: s.id,
  title: s.title,
  description: s.description,
  gradeLevel: s.gradeLevel,
  visibility: s.visibility,
  status: s.status,
  scheduledAt: s.scheduledAt,
  startedAt: s.startedAt,
  endedAt: s.endedAt,
  teacherName: s.teacher?.fullName,
});

const order = { LIVE: 0, SCHEDULED: 1, ENDED: 2 } as const;
const time = (d: Date | null) => (d ? d.getTime() : Number.MAX_SAFE_INTEGER);

@Injectable()
export class LiveService {
  constructor(
    @InjectRepository(LiveSession) private readonly sessions: Repository<LiveSession>,
    private readonly users: UsersService,
    private readonly jitsi: JitsiService,
  ) {}

  // ---------- enseignant ----------

  async create(teacher: User, dto: CreateLiveDto) {
    const s = await this.sessions.save({
      teacherId: teacher.id,
      title: dto.title,
      description: dto.description ?? '',
      gradeLevel: dto.gradeLevel,
      visibility: dto.visibility,
      status: LiveStatus.SCHEDULED,
      roomName: `dc-${randomUUID()}`,
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
    });
    return view(s);
  }

  async listForTeacher(teacherId: string) {
    const rows = await this.sessions.find({ where: { teacherId } });
    rows.sort(
      (a, b) =>
        order[a.status] - order[b.status] ||
        (a.status === LiveStatus.ENDED
          ? time(b.endedAt) - time(a.endedAt)
          : time(a.scheduledAt) - time(b.scheduledAt)),
    );
    return rows.map(view);
  }

  private async getOwned(teacherId: string, id: string): Promise<LiveSession> {
    const s = await this.sessions.findOne({ where: { id, teacherId } });
    if (!s) throw new NotFoundException({ code: 'NOT_FOUND' });
    return s;
  }

  async detailForTeacher(teacherId: string, id: string) {
    return view(await this.getOwned(teacherId, id));
  }

  async update(teacherId: string, id: string, dto: UpdateLiveDto) {
    const s = await this.getOwned(teacherId, id);
    if (s.status === LiveStatus.ENDED) throw new ConflictException({ code: 'SESSION_ENDED' });
    const { scheduledAt, ...rest } = dto;
    Object.assign(s, rest);
    if (scheduledAt) s.scheduledAt = new Date(scheduledAt);
    return view(await this.sessions.save(s));
  }

  async remove(teacherId: string, id: string) {
    await this.getOwned(teacherId, id);
    await this.sessions.delete(id);
    return { ok: true };
  }

  async start(teacherId: string, id: string) {
    const s = await this.getOwned(teacherId, id);
    if (s.status === LiveStatus.ENDED) throw new ConflictException({ code: 'SESSION_ENDED' });
    if (s.status === LiveStatus.SCHEDULED) {
      s.status = LiveStatus.LIVE;
      s.startedAt = new Date();
      await this.sessions.save(s);
    }
    return view(s);
  }

  async end(teacherId: string, id: string) {
    const s = await this.getOwned(teacherId, id);
    if (s.status !== LiveStatus.ENDED) {
      s.status = LiveStatus.ENDED;
      s.endedAt = new Date();
      await this.sessions.save(s);
    }
    return view(s);
  }

  async teacherJoin(teacher: User, id: string) {
    const s = await this.getOwned(teacher.id, id);
    if (s.status !== LiveStatus.LIVE) throw new ConflictException({ code: 'LIVE_NOT_STARTED' });
    return this.jitsi.join(s.roomName, teacher, true);
  }

  // ---------- élève ----------

  /** Même niveau, et (gratuit, ou premium d'un enseignant chez qui l'élève est inscrit). */
  private async canSee(student: User, s: LiveSession): Promise<boolean> {
    if (student.gradeLevel !== s.gradeLevel) return false;
    if (s.visibility === Visibility.FREE) return true;
    return (await this.users.enrolledTeacherIds(student.id)).includes(s.teacherId);
  }

  async listForStudent(studentId: string) {
    const student = await this.users.findById(studentId);
    if (!student || student.gradeLevel == null) return [];
    const ids = await this.users.enrolledTeacherIds(studentId);
    const qb = this.sessions
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.teacher', 't')
      .where('s.status IN (:...st)', { st: [LiveStatus.SCHEDULED, LiveStatus.LIVE] })
      .andWhere('s.gradeLevel = :g', { g: student.gradeLevel });
    if (ids.length) {
      qb.andWhere('(s.visibility = :free OR s.teacherId IN (:...ids))', { free: Visibility.FREE, ids });
    } else {
      qb.andWhere('s.visibility = :free', { free: Visibility.FREE });
    }
    const rows = await qb.getMany();
    rows.sort((a, b) => order[a.status] - order[b.status] || time(a.scheduledAt) - time(b.scheduledAt));
    return rows.map(view);
  }

  private async getForStudent(student: User, id: string): Promise<LiveSession> {
    const s = await this.sessions.findOne({ where: { id }, relations: { teacher: true } });
    if (!s || !(await this.canSee(student, s))) throw new NotFoundException({ code: 'NOT_FOUND' });
    return s;
  }

  async detailForStudent(student: User, id: string) {
    return view(await this.getForStudent(student, id));
  }

  async studentJoin(student: User, id: string) {
    const s = await this.getForStudent(student, id);
    if (s.status !== LiveStatus.LIVE) throw new ConflictException({ code: 'LIVE_NOT_STARTED' });
    return this.jitsi.join(s.roomName, student, false);
  }
}
