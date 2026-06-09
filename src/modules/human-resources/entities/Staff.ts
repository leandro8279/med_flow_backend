// staff.entity.ts
import { User } from '@/modules/users/entities/User';

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Leave } from './Leave';
import { Schedule } from './Schedule';

export enum ContractType {
  CLT = 'CLT', // Consolidação das Leis Trabalhistas
  PLANTAO = 'PLANTAO', // Plantonista
  TERCEIRIZADO = 'TERCEIRIZADO', // Terceirizado
}

@Entity('staff')
@Index(['department'])
@Index(['position'])
@Index(['contractType'])
export class Staff {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @OneToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ length: 100 })
  department: string;

  @Column({ length: 100 })
  position: string;

  @Column({ type: 'enum', enum: ContractType })
  contractType: ContractType;

  @Column({ name: 'weekly_hours', type: 'int' })
  weeklyHours: number;

  @Column({ name: 'hired_at', type: 'date' })
  hiredAt: Date;

  @Column({ name: 'terminated_at', type: 'date', nullable: true })
  terminatedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => Schedule, (schedule) => schedule.staff)
  schedules: Schedule[];

  @OneToMany(() => Leave, (leave) => leave.staff)
  leaves: Leave[];
}
