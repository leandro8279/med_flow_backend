import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BedTransfer } from './BedTransfer';
import { Hospitalization } from './Hospitalization';
import { Ward } from './Ward';

export enum BedType {
  STANDARD = 'STANDARD', // Padrão
  ICU = 'ICU', // UTI
  ISOLATION = 'ISOLATION', // Isolamento
  PEDIATRIC = 'PEDIATRIC', // Pediátrico
  MATERNITY = 'MATERNITY', // Maternidade
}

export enum BedStatus {
  AVAILABLE = 'AVAILABLE', // Disponível
  OCCUPIED = 'OCCUPIED', // Ocupado
  CLEANING = 'CLEANING', // Limpeza
  MAINTENANCE = 'MAINTENANCE', // Manutenção
  RESERVED = 'RESERVED', // Reservado
}

@Entity('beds')
@Index(['status'])
@Index(['wardId'])
@Index(['type', 'status'])
export class Bed {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'ward_id' })
  wardId: string;

  @ManyToOne(() => Ward, (ward) => ward.beds)
  @JoinColumn({ name: 'ward_id' })
  ward: Ward;

  @Column({ length: 10 })
  number: string;

  @Column({ type: 'enum', enum: BedType, default: BedType.STANDARD })
  type: BedType;

  @Column({ type: 'enum', enum: BedStatus, default: BedStatus.AVAILABLE })
  status: BedStatus;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => Hospitalization, (hospitalization) => hospitalization.bed)
  hospitalizations: Hospitalization[];

  @OneToMany(() => BedTransfer, (transfer) => transfer.fromBed)
  transfersFrom: BedTransfer[];

  @OneToMany(() => BedTransfer, (transfer) => transfer.toBed)
  transfersTo: BedTransfer[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
