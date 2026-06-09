import { makeInsurancePlansRepository } from '@/modules/billing/factories/repositories';
import { ListInsurancePlanService, IListInsurancePlanService } from '@/modules/billing/services/ListInsurancePlanService';

export function makeListInsurancePlanService(): IListInsurancePlanService {
  return new ListInsurancePlanService(makeInsurancePlansRepository());
}
