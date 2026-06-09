import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';
import { Patient } from '@/modules/patients/entities/Patient';

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BillItem } from './BillItem';
import { Glosa } from './Glosa';
import { InsurancePlan } from './InsurancePlan';

export enum BillStatus {
  OPEN = 'OPEN',
  CLOSED = 'CLOSED',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
  CONTESTED = 'CONTESTED',
}

@Entity('bills')
@Index(['patientId'])
@Index(['status'])
@Index(['hospitalizationId'])
@Index(['insurancePlanId'])
export class Bill {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'patient_id' })
  patientId: string;

  @ManyToOne(() => Patient)
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @Column({ name: 'hospitalization_id', nullable: true })
  hospitalizationId: string | null;

  @ManyToOne(() => Hospitalization, { nullable: true })
  @JoinColumn({ name: 'hospitalization_id' })
  hospitalization: Hospitalization | null;

  @Column({ name: 'insurance_plan_id', nullable: true })
  insurancePlanId: string | null;

  @ManyToOne(() => InsurancePlan, { nullable: true })
  @JoinColumn({ name: 'insurance_plan_id' })
  insurancePlan: InsurancePlan | null;

  @Column({ type: 'enum', enum: BillStatus, default: BillStatus.OPEN })
  status: BillStatus;

  @Column({ name: 'total_amount', type: 'decimal', precision: 10, scale: 2 })
  totalAmount: number;

  @Column({ name: 'discount_amount', type: 'decimal', precision: 10, scale: 2, default: 0 })
  discountAmount: number;

  @Column({ name: 'discount_approved_by', length: 255, nullable: true })
  discountApprovedBy: string | null;

  @Column({ name: 'paid_amount', type: 'decimal', precision: 10, scale: 2, default: 0 })
  paidAmount: number;

  @Column({ name: 'paid_at', type: 'timestamp', nullable: true })
  paidAt: Date | null;

  @Column({ name: 'nfse_number', length: 50, nullable: true })
  nfseNumber: string | null;

  @Column({ name: 'tiss_guide_number', length: 50, nullable: true })
  tissGuideNumber: string | null;

  @Column({ name: 'closed_at', type: 'timestamp', nullable: true })
  closedAt: Date | null;

  @OneToMany(() => BillItem, (item) => item.bill, { cascade: true })
  items: BillItem[];

  @OneToMany(() => Glosa, (glosa) => glosa.bill)
  glosas: Glosa[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
