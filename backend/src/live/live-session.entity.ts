import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Visibility } from '../courses/course.entity';
import { User } from '../users/user.entity';

export enum LiveStatus {
  SCHEDULED = 'SCHEDULED',
  LIVE = 'LIVE',
  ENDED = 'ENDED',
}

@Entity('live_sessions')
export class LiveSession {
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

  /** FREE : tous les élèves du niveau. PREMIUM : élèves inscrits chez l'enseignant. */
  @Column({ type: 'varchar' })
  visibility: Visibility;

  @Column({ type: 'varchar', default: LiveStatus.SCHEDULED })
  status: LiveStatus;

  /** Nom de salle imprévisible, jamais montré à un utilisateur non autorisé. */
  @Column({ name: 'room_name', unique: true })
  roomName: string;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt: Date | null;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ name: 'ended_at', type: 'timestamptz', nullable: true })
  endedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacher_id' })
  teacher: User;
}
