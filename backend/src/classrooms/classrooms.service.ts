import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { PupilCredentialsDto } from '../users/dto';
import { Role, toPublicUser, User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { ClassroomMember } from './classroom-member.entity';
import { Classroom } from './classroom.entity';
import { CreateClassroomDto } from './dto';

// Sans 0/O/1/I pour éviter les confusions quand un enfant recopie le code.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () =>
  Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

const isUniqueViolation = (e: unknown) =>
  e instanceof QueryFailedError &&
  (e.driverError as { code?: string })?.code === '23505';

@Injectable()
export class ClassroomsService {
  constructor(
    @InjectRepository(Classroom) private readonly classes: Repository<Classroom>,
    @InjectRepository(ClassroomMember) private readonly members: Repository<ClassroomMember>,
    private readonly users: UsersService,
    private readonly dataSource: DataSource,
  ) {}

  // ---------- enseignant ----------

  private async newCode(): Promise<string> {
    for (let i = 0; i < 10; i++) {
      const code = genCode();
      if (!(await this.classes.exists({ where: { inviteCode: code } }))) return code;
    }
    throw new Error('Impossible de générer un code unique');
  }

  async create(teacher: User, dto: CreateClassroomDto) {
    const c = await this.classes.save({
      teacherId: teacher.id,
      name: dto.name,
      gradeLevel: dto.gradeLevel,
      inviteCode: await this.newCode(),
    });
    return { id: c.id, name: c.name, gradeLevel: c.gradeLevel, inviteCode: c.inviteCode, memberCount: 0 };
  }

  async listForTeacher(teacherId: string) {
    const rows = await this.classes
      .createQueryBuilder('c')
      .loadRelationCountAndMap('c.memberCount', 'c.members')
      .where('c.teacherId = :teacherId', { teacherId })
      .orderBy('c.createdAt', 'DESC')
      .getMany();
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      gradeLevel: c.gradeLevel,
      inviteCode: c.inviteCode,
      memberCount: c.memberCount ?? 0,
    }));
  }

  private async getOwned(teacherId: string, id: string): Promise<Classroom> {
    const c = await this.classes.findOne({ where: { id, teacherId } });
    if (!c) throw new NotFoundException({ code: 'NOT_FOUND' });
    return c;
  }

  async detail(teacherId: string, id: string) {
    const c = await this.getOwned(teacherId, id);
    const ms = await this.members.find({
      where: { classroomId: id },
      relations: { student: true },
      order: { joinedAt: 'ASC' },
    });
    return {
      id: c.id,
      name: c.name,
      gradeLevel: c.gradeLevel,
      inviteCode: c.inviteCode,
      members: ms.map((m) => ({ ...toPublicUser(m.student), joinedAt: m.joinedAt })),
    };
  }

  async remove(teacherId: string, id: string) {
    await this.getOwned(teacherId, id);
    await this.classes.delete(id);
    return { ok: true };
  }

  async regenerateCode(teacherId: string, id: string) {
    const c = await this.getOwned(teacherId, id);
    c.inviteCode = await this.newCode();
    await this.classes.update(id, { inviteCode: c.inviteCode });
    return { inviteCode: c.inviteCode };
  }

  async removeMember(teacherId: string, classroomId: string, studentId: string) {
    await this.getOwned(teacherId, classroomId);
    const r = await this.members.delete({ classroomId, studentId });
    if (!r.affected) throw new NotFoundException({ code: 'NOT_FOUND' });
    return { ok: true };
  }

  /** L'enseignant crée directement le compte d'un élève et l'inscrit dans sa classe. */
  async createPupil(teacherId: string, classroomId: string, dto: PupilCredentialsDto) {
    const c = await this.getOwned(teacherId, classroomId);
    const pupil = await this.dataSource.transaction(async (m) => {
      const p = await this.users.create(
        {
          role: Role.STUDENT,
          fullName: dto.fullName,
          username: dto.username,
          password: dto.password,
          gradeLevel: c.gradeLevel,
        },
        m,
      );
      await m.getRepository(ClassroomMember).save({ classroomId: c.id, studentId: p.id });
      return p;
    });
    return toPublicUser(pupil);
  }

  // ---------- élève (ou parent au nom de son enfant) ----------

  async join(studentId: string, rawCode: string) {
    const student = await this.users.findById(studentId);
    if (!student || student.role !== Role.STUDENT) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
    if (student.gradeLevel == null) {
      throw new BadRequestException({ code: 'GRADE_REQUIRED' });
    }
    const c = await this.classes.findOne({
      where: { inviteCode: rawCode.trim().toUpperCase() },
      relations: { teacher: true },
    });
    if (!c) throw new NotFoundException({ code: 'INVALID_CODE' });
    if (c.gradeLevel !== student.gradeLevel) {
      throw new ConflictException({ code: 'GRADE_MISMATCH' });
    }
    if (await this.members.exists({ where: { classroomId: c.id, studentId } })) {
      throw new ConflictException({ code: 'ALREADY_MEMBER' });
    }
    try {
      await this.members.save({ classroomId: c.id, studentId });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException({ code: 'ALREADY_MEMBER' });
      throw e;
    }
    return { id: c.id, name: c.name, gradeLevel: c.gradeLevel, teacherName: c.teacher.fullName };
  }

  async listForStudent(studentId: string) {
    const ms = await this.members.find({
      where: { studentId },
      relations: { classroom: { teacher: true } },
      order: { joinedAt: 'ASC' },
    });
    return ms.map((m) => ({
      id: m.classroom.id,
      name: m.classroom.name,
      gradeLevel: m.classroom.gradeLevel,
      teacherName: m.classroom.teacher.fullName,
      joinedAt: m.joinedAt,
    }));
  }

  async leave(studentId: string, classroomId: string) {
    const r = await this.members.delete({ classroomId, studentId });
    if (!r.affected) throw new NotFoundException({ code: 'NOT_FOUND' });
    return { ok: true };
  }
}
