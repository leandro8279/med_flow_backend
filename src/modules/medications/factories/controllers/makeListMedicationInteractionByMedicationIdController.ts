import { ListMedicationInteractionByMedicationIdController } from '@/modules/medications/controllers/ListMedicationInteractionByMedicationIdController';
import { makeListMedicationInteractionByMedicationIdService } from '@/modules/medications/factories/services/makeListMedicationInteractionByMedicationIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListMedicationInteractionByMedicationIdController() {
  const listMedicationInteractionByMedicationIdService = makeListMedicationInteractionByMedicationIdService();
  return ExpressControllerAdapter(
    new ListMedicationInteractionByMedicationIdController(listMedicationInteractionByMedicationIdService),
  );
}
