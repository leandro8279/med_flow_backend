import { IMedicalRecordsRepository, MedicalRecordsRepository } from '@/modules/medical-records/repositories';

export function makeMedicalRecordsRepository(): IMedicalRecordsRepository {
  return new MedicalRecordsRepository();
}
