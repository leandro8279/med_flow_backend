import { Patient } from '@/modules/patients/entities/Patient';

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

import { MedicalEntry } from './MedicalEntry';
import { Prescription } from './Prescription';

@Entity('medical_records')
@Index(['patientId'])
export class MedicalRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'patient_id', unique: true })
  patientId: string;

  @OneToOne(() => Patient)
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @OneToMany(() => MedicalEntry, (entry) => entry.medicalRecord)
  entries: MedicalEntry[];

  @OneToMany(() => Prescription, (prescription) => prescription.medicalRecord)
  prescriptions: Prescription[];

  // @OneToMany(() => ExamOrder, (examOrder) => examOrder.medicalRecord)
  // examOrders: ExamOrder[];
  examOrders: any[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
