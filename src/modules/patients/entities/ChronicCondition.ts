import {
    Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn
} from 'typeorm';

import { Patient } from './Patient';

@Entity('chronic_conditions')
@Index(['patientId'])
@Index(['cid10'])
@Index(['condition'])
export class ChronicCondition {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'patient_id' })
  patientId: string;

  @ManyToOne(() => Patient, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @Column({ length: 255 })
  condition: string;

  @Column({ length: 10, nullable: true })
  cid10: string | null;

  @Column({ name: 'is_alert', default: true })
  isAlert: boolean;

  @Column({ name: 'diagnosed_at', type: 'date', nullable: true })
  diagnosedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
