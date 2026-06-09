import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import { ListMedicationService, IListMedicationService } from '@/modules/medications/services/ListMedicationService';

export function makeListMedicationService(): IListMedicationService {
  return new ListMedicationService(makeMedicationsRepository());
}
