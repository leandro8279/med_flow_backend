import { PrescriptionItem } from '@/modules/medical-records/entities/PrescriptionItem';
import { Batch } from '@/modules/pharmacies/entities/Batch';
import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';

import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

import { MedicationInteraction } from './MedicationInteraction';

@Entity('medications')
@Index(['name'])
@Index(['isControlled'])
export class Medication {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ name: 'generic_name', length: 255, nullable: true })
  genericName: string | null;

  @Column({ name: 'active_ingredient', length: 255, nullable: true })
  activeIngredient: string | null;

  @Column({ length: 100, nullable: true })
  concentration: string | null;

  @Column({ name: 'pharmaceutical_form', length: 100, nullable: true })
  pharmaceuticalForm: string | null;

  @Column({ length: 255, nullable: true })
  manufacturer: string | null;

  @Column({ length: 50, nullable: true })
  anvisa: string | null;

  @Column({ name: 'is_controlled', default: false })
  isControlled: boolean;

  @Column({ name: 'controlled_class', length: 50, nullable: true })
  controlledClass: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'min_stock', default: 0 })
  minStock: number;

  @Column({ name: 'current_stock', default: 0 })
  currentStock: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Batch, (batch) => batch.medication)
  batches: Batch[];

  @OneToMany(() => PrescriptionItem, (item) => item.medication)
  prescriptionItems: PrescriptionItem[];

  @OneToMany(() => MedicationInteraction, (interaction) => interaction.medication1)
  interactions1: MedicationInteraction[];

  @OneToMany(() => MedicationInteraction, (interaction) => interaction.medication2)
  interactions2: MedicationInteraction[];

  @OneToMany(() => Dispensation, (dispensation) => dispensation.medication)
  dispensations: Dispensation[];
}
