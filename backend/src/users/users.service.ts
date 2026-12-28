import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, EntityManager, QueryFailedError, Repository } from 'typeorm';
import { CreateChildDto } from './dto';
import { ParentChild } from './parent-child.entity';
import { Role, User } from './user.entity';

interface CreateUserInput {
  role: Role;
  fullName: string;
  password: string;
  email?: string;
  username?: string;
  gradeLevel?: number;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(ParentChild) private readonly links: Repository<ParentChild>,
    private readonly dataSource: DataSource,
  ) {}

  findById(id: string) {
    return this.users.findOne({ where: { id } });
  }

  /** Connexion par email (si l'identifiant contient @) ou par nom d'utilisateur. */
  findForLogin(identifier: string) {
    const id = identifier.trim().toLowerCase();
    const column = id.includes('@') ? 'email' : 'username';
    return this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where(`u.${column} = :id`, { id })
      .getOne();
  }

  async create(input: CreateUserInput, manager?: EntityManager): Promise<User> {
    const repo = manager ? manager.getRepository(User) : this.users;
    const email = input.email?.trim().toLowerCase();
    const username = input.username?.trim().toLowerCase();

    if (email && (await repo.exists({ where: { email } }))) {
      throw new ConflictException({ code: 'EMAIL_TAKEN' });
    }
    if (username && (await repo.exists({ where: { username } }))) {
      throw new ConflictException({ code: 'USERNAME_TAKEN' });
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    try {
      return await repo.save(
        repo.create({
          role: input.role,
          fullName: input.fullName.trim(),
          email: email ?? null,
          username: username ?? null,
          gradeLevel: input.gradeLevel ?? null,
          passwordHash,
        }),
      );
    } catch (e) {
      // Course entre deux requêtes simultanées : la contrainte UNIQUE a le dernier mot.
      if (
        e instanceof QueryFailedError &&
        (e.driverError as { code?: string })?.code === '23505'
      ) {
        const detail = String((e.driverError as { constraint?: string }).constraint);
        throw new ConflictException({
          code: detail.includes('email') ? 'EMAIL_TAKEN' : 'USERNAME_TAKEN',
        });
      }
      throw e;
    }
  }

  /** Un parent crée le compte de son enfant (identifiant + mot de passe, sans email). */
  createChild(parent: User, dto: CreateChildDto): Promise<User> {
    return this.dataSource.transaction(async (m) => {
      const child = await this.create(
        {
          role: Role.STUDENT,
          fullName: dto.fullName,
          username: dto.username,
          password: dto.password,
          gradeLevel: dto.gradeLevel,
        },
        m,
      );
      await m
        .getRepository(ParentChild)
        .save({ parentId: parent.id, childId: child.id });
      return child;
    });
  }

  async listChildren(parentId: string): Promise<User[]> {
    const links = await this.links.find({
      where: { parentId },
      relations: { child: true },
      order: { createdAt: 'ASC' },
    });
    return links.map((l) => l.child);
  }

  /** Lève NOT_FOUND si cet enfant n'appartient pas à ce parent. */
  async assertParentOf(parentId: string, childId: string): Promise<void> {
    if (!(await this.links.exists({ where: { parentId, childId } }))) {
      throw new NotFoundException({ code: 'NOT_FOUND' });
    }
  }

  /**
   * Change le niveau d'un enfant (passage à l'année suivante, correction...).
   * Il quitte alors les classes d'un autre niveau.
   */
  async setChildGrade(parentId: string, childId: string, gradeLevel: number): Promise<User> {
    await this.assertParentOf(parentId, childId);
    await this.dataSource.transaction(async (m) => {
      await m.getRepository(User).update(childId, { gradeLevel });
      await m.query(
        `DELETE FROM classroom_members
         WHERE student_id = $1
           AND classroom_id IN (SELECT id FROM classrooms WHERE grade_level <> $2)`,
        [childId, gradeLevel],
      );
    });
    return (await this.findById(childId))!;
  }

  /** Enseignants chez qui l'élève est inscrit (accès au contenu premium). */
  async enrolledTeacherIds(studentId: string): Promise<string[]> {
    const rows: { teacher_id: string }[] = await this.dataSource.query(
      `SELECT DISTINCT c.teacher_id FROM classroom_members m
       JOIN classrooms c ON c.id = m.classroom_id WHERE m.student_id = $1`,
      [studentId],
    );
    return rows.map((r) => r.teacher_id);
  }
}
