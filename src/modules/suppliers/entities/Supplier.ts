import { Batch } from '@/modules/pharmacies/entities/Batch';

import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

@Entity('suppliers')
@Index(['cnpj'])
export class Supplier {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 14, unique: true })
  cnpj: string;

  @Column({ length: 20, nullable: true })
  phone: string | null;

  @Column({ length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'json', nullable: true })
  address: Record<string, unknown> | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => Batch, (batch) => batch.supplier)
  batches: Batch[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
