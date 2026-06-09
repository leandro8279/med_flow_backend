import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import { UpdateMedicationService, IUpdateMedicationService } from '@/modules/medications/services/UpdateMedicationService';

export function makeUpdateMedicationService(): IUpdateMedicationService {
  return new UpdateMedicationService(makeMedicationsRepository());
}
