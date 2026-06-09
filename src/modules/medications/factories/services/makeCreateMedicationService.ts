import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import { CreateMedicationService, ICreateMedicationService } from '@/modules/medications/services/CreateMedicationService';

export function makeCreateMedicationService(): ICreateMedicationService {
  return new CreateMedicationService(makeMedicationsRepository());
}
