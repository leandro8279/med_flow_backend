import { Prescription } from '@/modules/medical-records/entities/Prescription';
import { Medication } from '@/modules/medications/entities/Medication';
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
} from 'typeorm';

import { DispensationItem } from './DispensationItem';

@Entity('dispensations')
@Index(['patientId'])
@Index(['prescriptionId'])
@Index(['createdAt'])
export class Dispensation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'prescription_id' })
  prescriptionId: string;

  @ManyToOne(() => Prescription)
  @JoinColumn({ name: 'prescription_id' })
  prescription: Prescription;

  @Column({ name: 'medication_id' })
  medicationId: string;

  @ManyToOne(() => Medication)
  @JoinColumn({ name: 'medication_id' })
  medication: Medication;

  @Column({ name: 'patient_id' })
  patientId: string;

  @Column({ name: 'dispensed_by_id' })
  dispensedById: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'dispensed_by_id' })
  dispensedBy: User;

  @Column({ name: 'second_check_by', nullable: true })
  secondCheckBy: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'second_check_by' })
  secondChecker: User | null;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ name: 'return_reason', type: 'text', nullable: true })
  returnReason: string | null;

  @Column({ name: 'is_returned', default: false })
  isReturned: boolean;

  @Column({ name: 'returned_at', type: 'timestamp', nullable: true })
  returnedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => DispensationItem, (item) => item.dispensation, { cascade: true })
  items: DispensationItem[];
}
