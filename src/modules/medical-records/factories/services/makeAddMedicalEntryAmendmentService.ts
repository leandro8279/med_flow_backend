import {
  makeMedicalEntriesRepository,
  makeMedicalEntryAmendmentsRepository,
} from '@/modules/medical-records/factories/repositories';
import {
  AddMedicalEntryAmendmentService,
  IAddMedicalEntryAmendmentService,
} from '@/modules/medical-records/services/AddMedicalEntryAmendmentService';

export function makeAddMedicalEntryAmendmentService(): IAddMedicalEntryAmendmentService {
  return new AddMedicalEntryAmendmentService(makeMedicalEntryAmendmentsRepository(), makeMedicalEntriesRepository());
}
