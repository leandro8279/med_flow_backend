import { IMedicationsRepository, MedicationsRepository } from '@/modules/medications/repositories';

export function makeMedicationsRepository(): IMedicationsRepository {
  return new MedicationsRepository();
}
