import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import {
  IListMedicationStockAlertsService,
  ListMedicationStockAlertsService,
} from '@/modules/medications/services/ListMedicationStockAlertsService';
import { makeBatchRepository } from '@/modules/pharmacies/factories/repositories';

export function makeListMedicationStockAlertsService(): IListMedicationStockAlertsService {
  return new ListMedicationStockAlertsService(makeBatchRepository(), makeMedicationsRepository());
}
