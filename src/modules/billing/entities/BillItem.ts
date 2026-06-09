import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Bill } from './Bill';

@Entity('bill_items')
@Index(['billId'])
export class BillItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'bill_id' })
  billId: string;

  @ManyToOne(() => Bill, (bill) => bill.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'bill_id' })
  bill: Bill;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'tuss_code', length: 20, nullable: true })
  tussCode: string | null;

  @Column({ name: 'cbhpm_code', length: 20, nullable: true })
  cbhpmCode: string | null;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ name: 'unit_price', type: 'decimal', precision: 10, scale: 2 })
  unitPrice: number;

  @Column({ name: 'total_price', type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ name: 'is_glossed', default: false })
  isGlossed: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
