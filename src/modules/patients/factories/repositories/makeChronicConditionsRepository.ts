import { IChronicConditionsRepository, ChronicConditionsRepository } from '@/modules/patients/repositories';

export function makeChronicConditionsRepository(): IChronicConditionsRepository {
  return new ChronicConditionsRepository();
}
