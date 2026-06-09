import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import { GetMedicationByIdService, IGetMedicationByIdService } from '@/modules/medications/services/GetMedicationByIdService';

export function makeGetMedicationByIdService(): IGetMedicationByIdService {
  return new GetMedicationByIdService(makeMedicationsRepository());
}
