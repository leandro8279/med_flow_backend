import { makeMedicationInteractionsRepository } from '@/modules/medications/factories/repositories';
import {
  IListMedicationInteractionByMedicationIdService,
  ListMedicationInteractionByMedicationIdService,
} from '@/modules/pharmacies/services/ListMedicationInteractionByMedicationIdService';

export function makeListMedicationInteractionByMedicationIdService(): IListMedicationInteractionByMedicationIdService {
  return new ListMedicationInteractionByMedicationIdService(makeMedicationInteractionsRepository());
}
