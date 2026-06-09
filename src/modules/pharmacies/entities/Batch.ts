import { Medication } from '@/modules/medications/entities/Medication';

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

import { Supplier } from '../../suppliers/entities/Supplier';
import { DispensationItem } from './DispensationItem';

@Entity('batches')
@Index(['medicationId'])
@Index(['expirationDate'])
@Index(['isBlocked'])
export class Batch {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'medication_id' })
  medicationId: string;

  @ManyToOne(() => Medication, (medication) => medication.batches)
  @JoinColumn({ name: 'medication_id' })
  medication: Medication;

  @Column({ name: 'batch_number', length: 100 })
  batchNumber: string;

  @Column({ name: 'supplier_id', nullable: true })
  supplierId: string | null;

  @ManyToOne(() => Supplier, (supplier) => supplier.batches, { nullable: true })
  @JoinColumn({ name: 'supplier_id' })
  supplier: Supplier | null;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ name: 'remaining_quantity', type: 'int' })
  remainingQuantity: number;

  @Column({ name: 'manufacturing_date', type: 'timestamp', nullable: true })
  manufacturingDate: Date | null;

  @Column({ name: 'expiration_date', type: 'timestamp' })
  expirationDate: Date;

  @Column({ name: 'purchase_price', type: 'decimal', precision: 10, scale: 2 })
  purchasePrice: number;

  @Column({ name: 'is_blocked', default: false })
  isBlocked: boolean;

  @Column({ name: 'block_reason', type: 'text', nullable: true })
  blockReason: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => DispensationItem, (item) => item.batch)
  dispensationItems: DispensationItem[];
}
