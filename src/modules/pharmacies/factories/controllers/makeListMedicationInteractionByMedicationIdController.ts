import { ListMedicationInteractionByMedicationIdController } from '@/modules/pharmacies/controllers/ListMedicationInteractionByMedicationIdController';
import { makeListMedicationInteractionByMedicationIdService } from '@/modules/pharmacies/factories/services/makeListMedicationInteractionByMedicationIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListMedicationInteractionByMedicationIdController() {
  const listMedicationInteractionByMedicationIdService = makeListMedicationInteractionByMedicationIdService();
  return ExpressControllerAdapter(
    new ListMedicationInteractionByMedicationIdController(listMedicationInteractionByMedicationIdService),
  );
}
