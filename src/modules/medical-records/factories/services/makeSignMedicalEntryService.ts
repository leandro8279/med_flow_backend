import { makeMedicalEntriesRepository } from '@/modules/medical-records/factories/repositories';
import {
  ISignMedicalEntryService,
  SignMedicalEntryService,
} from '@/modules/medical-records/services/SignMedicalEntryService';

export function makeSignMedicalEntryService(): ISignMedicalEntryService {
  return new SignMedicalEntryService(makeMedicalEntriesRepository());
}
