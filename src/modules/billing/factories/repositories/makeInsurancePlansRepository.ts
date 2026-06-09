import { IInsurancePlansRepository, InsurancePlansRepository } from '@/modules/billing/repositories';

export function makeInsurancePlansRepository(): IInsurancePlansRepository {
  return new InsurancePlansRepository();
}
