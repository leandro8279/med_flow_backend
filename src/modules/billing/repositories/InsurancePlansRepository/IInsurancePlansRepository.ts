import { InsurancePlan } from '@/modules/billing/entities/InsurancePlan';

export interface IInsurancePlansRepository {
  list(): Promise<IInsurancePlansRepository.Result[]>;
}

export namespace IInsurancePlansRepository {
  export type Result = InsurancePlan;
}
