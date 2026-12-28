import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum Role {
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
  PARENT = 'PARENT',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: Role, enumName: 'user_role' })
  role: Role;

  @Column({ name: 'full_name' })
  fullName: string;

  /** Enseignants et parents se connectent avec l'email. */
  @Column({ type: 'varchar', unique: true, nullable: true })
  email: string | null;

  /** Les élèves se connectent avec un nom d'utilisateur (pas d'email). */
  @Column({ type: 'varchar', unique: true, nullable: true })
  username: string | null;

  /** Niveau primaire de l'élève (1 à 6). Null pour les autres rôles. */
  @Column({ name: 'grade_level', type: 'smallint', nullable: true })
  gradeLevel: number | null;

  @Column({ name: 'password_hash', select: false })
  passwordHash: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

export interface PublicUser {
  id: string;
  role: Role;
  fullName: string;
  email: string | null;
  username: string | null;
  gradeLevel: number | null;
}

export function toPublicUser(u: User): PublicUser {
  return {
    id: u.id,
    role: u.role,
    fullName: u.fullName,
    email: u.email,
    username: u.username,
    gradeLevel: u.gradeLevel ?? null,
  };
}
