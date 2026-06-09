import {
    Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn
} from 'typeorm';

import { Patient } from './Patient';

export enum AllergySeverity {
  MILD = 'MILD', // Leve
  MODERATE = 'MODERATE', // Moderado
  SEVERE = 'SEVERE', // Grave
  LIFE_THREATENING = 'LIFE_THREATENING', // Potencialmente fatal
}

@Entity('allergies')
@Index(['patientId'])
@Index(['severity'])
@Index(['substance'])
export class Allergy {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'patient_id' })
  patientId: string;

  @ManyToOne(() => Patient, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'patient_id' })
  patient: Patient;

  @Column({ length: 255 })
  substance: string;

  @Column({
    type: 'enum',
    enum: AllergySeverity,
    default: AllergySeverity.MILD,
  })
  severity: AllergySeverity;

  @Column({ type: 'text', nullable: true })
  reaction: string | null;

  @Column({ name: 'is_alert', default: true })
  isAlert: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
