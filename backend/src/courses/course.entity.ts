import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { CourseFile } from './course-file.entity';

export enum Subject {
  ARABIC = 'ARABIC',
  FRENCH = 'FRENCH',
  MATH = 'MATH',
  SCIENCE = 'SCIENCE',
  ENGLISH = 'ENGLISH',
  OTHER = 'OTHER',
}

/** FREE : visible par tous les élèves du niveau. PREMIUM : réservé aux élèves inscrits chez l'enseignant. */
export enum Visibility {
  FREE = 'FREE',
  PREMIUM = 'PREMIUM',
}

export enum CourseStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
}

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'teacher_id' })
  teacherId: string;

  @Column()
  title: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ name: 'grade_level', type: 'smallint' })
  gradeLevel: number;

  @Column({ type: 'varchar' })
  subject: Subject;

  @Column({ type: 'varchar' })
  visibility: Visibility;

  @Column({ type: 'varchar', default: CourseStatus.DRAFT })
  status: CourseStatus;

  @Column({ name: 'published_at', type: 'timestamp', nullable: true })
  publishedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacher_id' })
  teacher: User;

  @OneToMany(() => CourseFile, (f) => f.course)
  files: CourseFile[];

  /** Rempli uniquement par loadRelationCountAndMap. */
  fileCount?: number;
}
