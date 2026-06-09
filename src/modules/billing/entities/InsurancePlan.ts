import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';

import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

import { Bill } from './Bill';
import { Coverage } from './Coverage';
import { WaitingPeriod } from './WaitingPeriod';

export enum InsurancePlanType {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
  SELF_PAY = 'SELF_PAY',
}

@Entity('insurance_plans')
@Index(['ansCode'])
@Index(['isActive'])
export class InsurancePlan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ name: 'ans_code', length: 20, nullable: true })
  ansCode: string | null;

  @Column({ type: 'enum', enum: InsurancePlanType })
  type: InsurancePlanType;

  @Column({ name: 'contract_number', length: 50, nullable: true })
  contractNumber: string | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @OneToMany(() => WaitingPeriod, (period) => period.insurancePlan)
  waitingPeriods: WaitingPeriod[];

  @OneToMany(() => Hospitalization, (hospitalization) => hospitalization.insurancePlan)
  hospitalizations: Hospitalization[];

  @OneToMany(() => Bill, (bill) => bill.insurancePlan)
  bills: Bill[];

  @OneToMany(() => Coverage, (coverage) => coverage.insurancePlan)
  coverages: Coverage[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
