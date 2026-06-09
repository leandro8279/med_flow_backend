import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Bill } from './Bill';

export enum GlosaStatus {
  PENDING = 'PENDING',
  CONTESTED = 'CONTESTED',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

@Entity('glosas')
@Index(['billId'])
@Index(['status'])
@Index(['billItemId'])
export class Glosa {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'bill_id' })
  billId: string;

  @ManyToOne(() => Bill, (bill) => bill.glosas)
  @JoinColumn({ name: 'bill_id' })
  bill: Bill;

  @Column({ name: 'bill_item_id', nullable: true })
  billItemId: string | null;

  @Column({ type: 'text' })
  reason: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ type: 'enum', enum: GlosaStatus, default: GlosaStatus.PENDING })
  status: GlosaStatus;

  @Column({ name: 'contested_at', type: 'timestamp', nullable: true })
  contestedAt: Date | null;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  resolution: string | null;

  @Column({ name: 'contested_by', length: 255, nullable: true })
  contestedBy: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
