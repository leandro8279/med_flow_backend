import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { InsurancePlan } from './InsurancePlan';

@Entity('waiting_periods')
@Index(['insurancePlanId'])
export class WaitingPeriod {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'insurance_plan_id' })
  insurancePlanId: string;

  @ManyToOne(() => InsurancePlan, (plan) => plan.waitingPeriods)
  @JoinColumn({ name: 'insurance_plan_id' })
  insurancePlan: InsurancePlan;

  @Column({ name: 'procedure_code', length: 50 })
  procedureCode: string;

  @Column({ type: 'int' })
  days: number;
}
