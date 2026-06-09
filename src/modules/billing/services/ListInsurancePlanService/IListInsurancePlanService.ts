import { InsurancePlan } from '@/modules/billing/entities/InsurancePlan';

export namespace IListInsurancePlanService {
  export type Response = InsurancePlan[];
}

export interface IListInsurancePlanService {
  execute(): Promise<IListInsurancePlanService.Response>;
}
