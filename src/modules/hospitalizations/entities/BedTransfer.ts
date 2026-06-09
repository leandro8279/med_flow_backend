import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Bed } from './Bed';
import { Hospitalization } from './Hospitalization';

@Entity('bed_transfers')
@Index(['hospitalizationId'])
@Index(['fromBedId'])
@Index(['toBedId'])
@Index(['transferredAt'])
export class BedTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'hospitalization_id' })
  hospitalizationId: string;

  @ManyToOne(() => Hospitalization)
  @JoinColumn({ name: 'hospitalization_id' })
  hospitalization: Hospitalization;

  @Column({ name: 'from_bed_id' })
  fromBedId: string;

  @ManyToOne(() => Bed)
  @JoinColumn({ name: 'from_bed_id' })
  fromBed: Bed;

  @Column({ name: 'to_bed_id' })
  toBedId: string;

  @ManyToOne(() => Bed)
  @JoinColumn({ name: 'to_bed_id' })
  toBed: Bed;

  @Column({ type: 'text', nullable: true })
  reason: string | null;

  @Column({ name: 'transferred_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  transferredAt: Date;

  @Column({ name: 'transferred_by', length: 255 })
  transferredBy: string;
}
