import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';
import { User } from '@/modules/users/entities/User';

// prescription.entity.ts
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

import { MedicalRecord } from './MedicalRecord';
import { PrescriptionItem } from './PrescriptionItem';

@Entity('prescriptions')
@Index(['medicalRecordId'])
@Index(['isActive'])
@Index(['prescriberId'])
@Index(['createdAt'])
export class Prescription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'medical_record_id' })
  medicalRecordId: string;

  @ManyToOne(() => MedicalRecord, (record) => record.prescriptions)
  @JoinColumn({ name: 'medical_record_id' })
  medicalRecord: MedicalRecord;

  @Column({ name: 'prescriber_id' })
  prescriberId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'prescriber_id' })
  prescriber: User;

  @Column({ length: 10 })
  cid10: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'valid_until', type: 'date', nullable: true })
  validUntil: Date | null;

  @Column({ name: 'is_controlled', default: false })
  isControlled: boolean;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => PrescriptionItem, (item) => item.prescription, { cascade: true })
  items: PrescriptionItem[];

  @OneToMany(() => Dispensation, (dispensation) => dispensation.prescription)
  dispensations: Dispensation[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
