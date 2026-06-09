import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Medication } from './Medication';

export enum InteractionSeverity {
  MILD = 'MILD',
  MODERATE = 'MODERATE',
  SEVERE = 'SEVERE',
  CONTRAINDICATED = 'CONTRAINDICATED',
}

@Entity('medication_interactions')
@Index(['medication1Id', 'medication2Id'], { unique: true })
export class MedicationInteraction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'medication1_id' })
  medication1Id: string;

  @ManyToOne(() => Medication, (medication) => medication.interactions1)
  @JoinColumn({ name: 'medication1_id' })
  medication1: Medication;

  @Column({ name: 'medication2_id' })
  medication2Id: string;

  @ManyToOne(() => Medication, (medication) => medication.interactions2)
  @JoinColumn({ name: 'medication2_id' })
  medication2: Medication;

  @Column({ type: 'enum', enum: InteractionSeverity })
  severity: InteractionSeverity;

  @Column({ type: 'text' })
  description: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
