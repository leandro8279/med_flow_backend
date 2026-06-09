import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import { makeBatchRepository } from '@/modules/pharmacies/factories/repositories';
import {
  IListMedicationAlertsServiceService,
  ListMedicationAlertsServiceService,
} from '@/modules/pharmacies/services/ListMedicationAlertsServiceService';

export function makeListMedicationAlertsServiceService(): IListMedicationAlertsServiceService {
  return new ListMedicationAlertsServiceService(makeMedicationsRepository(), makeBatchRepository());
}
