import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { ExamOrder } from './ExamOrder';

export enum ExamCategory {
  LABORATORY = 'LABORATORY',
  IMAGING = 'IMAGING',
  CARDIOLOGY = 'CARDIOLOGY',
  PATHOLOGY = 'PATHOLOGY',
  OTHER = 'OTHER',
}

@Entity('exam_types')
@Index(['code'], { unique: true })
@Index(['category'])
export class ExamType {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 50, unique: true })
  code: string;

  @Column({ type: 'enum', enum: ExamCategory })
  category: ExamCategory;

  @Column({ name: 'max_report_days', default: 2 })
  maxReportDays: number;

  @Column({ type: 'json', nullable: true })
  referenceValues: { [key: string]: any } | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => ExamOrder, (examOrder) => examOrder.examType)
  examOrders: ExamOrder[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
