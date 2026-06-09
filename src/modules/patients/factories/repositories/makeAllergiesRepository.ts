import { AllergiesRepository, IAllergiesRepository } from '@/modules/patients/repositories';

export function makeAllergiesRepository(): IAllergiesRepository {
  return new AllergiesRepository();
}
