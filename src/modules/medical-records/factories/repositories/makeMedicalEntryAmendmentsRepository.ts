import { IMedicalEntryAmendmentsRepository, MedicalEntryAmendmentsRepository } from '@/modules/medical-records/repositories';

export function makeMedicalEntryAmendmentsRepository(): IMedicalEntryAmendmentsRepository {
  return new MedicalEntryAmendmentsRepository();
}
