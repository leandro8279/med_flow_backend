import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { InsurancePlan } from './InsurancePlan';

@Entity('coverages')
@Index(['insurancePlanId', 'procedureCode'], { unique: true })
export class Coverage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'insurance_plan_id' })
  insurancePlanId: string;

  @ManyToOne(() => InsurancePlan, (plan) => plan.coverages)
  @JoinColumn({ name: 'insurance_plan_id' })
  insurancePlan: InsurancePlan;

  @Column({ name: 'procedure_code', length: 50 })
  procedureCode: string;

  @Column({ name: 'procedure_name', length: 255 })
  procedureName: string;

  @Column({ name: 'is_covered', default: true })
  isCovered: boolean;

  @Column({ name: 'co_payment', type: 'decimal', precision: 10, scale: 2, nullable: true })
  coPayment: number | null;
}
