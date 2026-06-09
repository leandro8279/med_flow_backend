import { Medication } from '@/modules/medications/entities/Medication';

import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Prescription } from './Prescription';

@Entity('prescription_items')
@Index(['prescriptionId'])
@Index(['medicationId'])
export class PrescriptionItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'prescription_id' })
  prescriptionId: string;

  @ManyToOne(() => Prescription, (prescription) => prescription.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'prescription_id' })
  prescription: Prescription;

  @Column({ name: 'medication_id' })
  medicationId: string;

  @ManyToOne(() => Medication)
  @JoinColumn({ name: 'medication_id' })
  medication: Medication;

  @Column({ length: 100 })
  dosage: string;

  @Column({ length: 100 })
  frequency: string;

  @Column({ length: 100, nullable: true })
  duration: string | null;

  @Column({ type: 'text', nullable: true })
  instructions: string | null;

  @Column({ type: 'int' })
  quantity: number;
}
