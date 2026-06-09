import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Batch } from './Batch';
import { Dispensation } from './Dispensation';

@Entity('dispensation_items')
@Index(['dispensationId'])
@Index(['batchId'])
export class DispensationItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'dispensation_id' })
  dispensationId: string;

  @ManyToOne(() => Dispensation, (dispensation) => dispensation.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dispensation_id' })
  dispensation: Dispensation;

  @Column({ name: 'batch_id' })
  batchId: string;

  @ManyToOne(() => Batch)
  @JoinColumn({ name: 'batch_id' })
  batch: Batch;

  @Column({ type: 'int' })
  quantity: number;
}
