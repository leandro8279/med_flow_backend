import {
  makeMedicalEntriesRepository,
  makeMedicalRecordsRepository,
} from '@/modules/medical-records/factories/repositories';
import {
  AddMedicalEntryService,
  IAddMedicalEntryService,
} from '@/modules/medical-records/services/AddMedicalEntryService';

export function makeAddMedicalEntryService(): IAddMedicalEntryService {
  return new AddMedicalEntryService(makeMedicalEntriesRepository(), makeMedicalRecordsRepository());
}
