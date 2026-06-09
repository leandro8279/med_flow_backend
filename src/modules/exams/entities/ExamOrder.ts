import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import { User } from '@/modules/users/entities/User';

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { ExamResult } from './ExamResult';
import { ExamType } from './ExamType';

export enum ExamPriority {
  ROUTINE = 'ROUTINE',
  URGENT = 'URGENT',
  CRITICAL = 'CRITICAL',
}

export enum ExamOrderStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

@Entity('exam_orders')
@Index(['medicalRecordId'])
@Index(['status'])
@Index(['requesterId'])
@Index(['examTypeId'])
export class ExamOrder {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'medical_record_id' })
  medicalRecordId: string;

  @ManyToOne(() => MedicalRecord)
  @JoinColumn({ name: 'medical_record_id' })
  medicalRecord: MedicalRecord;

  @Column({ name: 'requester_id' })
  requesterId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'requester_id' })
  requester: User;

  @Column({ name: 'exam_type_id' })
  examTypeId: string;

  @ManyToOne(() => ExamType, (examType) => examType.examOrders)
  @JoinColumn({ name: 'exam_type_id' })
  examType: ExamType;

  @Column({ type: 'enum', enum: ExamPriority, default: ExamPriority.ROUTINE })
  priority: ExamPriority;

  @Column({ type: 'enum', enum: ExamOrderStatus, default: ExamOrderStatus.PENDING })
  status: ExamOrderStatus;

  @Column({ name: 'clinical_info', type: 'text', nullable: true })
  clinicalInfo: string | null;

  @Column({ type: 'timestamp', nullable: true })
  deadline: Date | null;

  @OneToOne(() => ExamResult, (result) => result.examOrder)
  result: ExamResult | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
