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

import { ExamOrder } from './ExamOrder';

@Entity('exam_results')
@Index(['examOrderId'], { unique: true })
@Index(['validatedById'])
@Index(['isCritical'])
export class ExamResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'exam_order_id', unique: true })
  examOrderId: string;

  @OneToOne(() => ExamOrder, (examOrder) => examOrder.result)
  @JoinColumn({ name: 'exam_order_id' })
  examOrder: ExamOrder;

  @Column({ name: 'validated_by_id' })
  validatedById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'validated_by_id' })
  validatedBy: User;

  @Column({ type: 'json' })
  result: any;

  @Column({ name: 'is_critical', default: false })
  isCritical: boolean;

  @Column({ name: 'critical_notified_at', type: 'timestamp', nullable: true })
  criticalNotifiedAt: Date | null;

  @Column({ name: 'validated_at', type: 'timestamp', nullable: true })
  validatedAt: Date | null;

  @Column({ name: 'report_file_key', length: 255, nullable: true })
  reportFileKey: string | null;

  @Column({ type: 'int', default: 1 })
  version: number;

  @Column({ name: 'previous_version_id', nullable: true })
  previousVersionId: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
