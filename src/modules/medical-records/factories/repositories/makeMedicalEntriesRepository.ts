import { IMedicalEntriesRepository, MedicalEntriesRepository } from '@/modules/medical-records/repositories';

export function makeMedicalEntriesRepository(): IMedicalEntriesRepository {
  return new MedicalEntriesRepository();
}
