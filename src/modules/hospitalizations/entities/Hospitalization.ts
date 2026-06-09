import { InsurancePlan } from '@/modules/billing/entities/InsurancePlan';
// hospitalization.entity.ts
import { Patient } from '@/modules/patients/entities/Patient';
import { User } from '@/modules/users/entities/User';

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

import { Bed } from './Bed';
import { BedTransfer } from './BedTransfer';

export enum HospitalizationStatus {
  ACTIVE = 'ACTIVE', // Ativo
  DISCHARGED = 'DISCHARGED', // Alta
  TRANSFERRED = 'TRANSFERRED', // Transferido
}

@Entity('hospitalizations')
@Index(['patientId'])
@Index(['status'])
@Index(['bedId'])
@Index(['admittedAt'])
@Index(['status', 'admittedAt'])
export class Hospitalization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'patient_id' })
  patientId: string;

  @ManyToOne(() => Patient)
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @Column({ name: 'bed_id' })
  bedId: string;

  @ManyToOne(() => Bed)
  @JoinColumn({ name: 'bed_id' })
  bed: Bed;

  @Column({ name: 'admitting_doctor_id' })
  admittingDoctorId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'admitting_doctor_id' })
  admittingDoctor: User;

  @Column({ name: 'admitted_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  admittedAt: Date;

  @Column({ name: 'authorized_days', type: 'int', nullable: true })
  authorizedDays: number | null;

  @Column({ name: 'insurance_plan_id', nullable: true })
  insurancePlanId: string | null;

  @Column({ type: 'enum', enum: HospitalizationStatus, default: HospitalizationStatus.ACTIVE })
  status: HospitalizationStatus;

  @Column({ name: 'diagnosis_at_admission', type: 'text', nullable: true })
  diagnosisAtAdmission: string | null;

  @Column({ name: 'discharged_at', type: 'timestamp', nullable: true })
  dischargedAt: Date | null;

  @Column({ name: 'discharged_by', length: 255, nullable: true })
  dischargedBy: string | null;

  @Column({ name: 'discharge_reason', type: 'text', nullable: true })
  dischargeReason: string | null;

  @Column({ name: 'discharge_condition', length: 255, nullable: true })
  dischargeCondition: string | null;

  @Column({ name: 'daily_rate', type: 'decimal', precision: 10, scale: 2, default: 0 })
  dailyRate: number;

  @OneToMany(() => BedTransfer, (transfer) => transfer.hospitalization)
  bedTransfers: BedTransfer[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => InsurancePlan, (plan) => plan.hospitalizations)
  @JoinColumn({ name: 'insurance_plan_id' })
  insurancePlan: InsurancePlan;
}
