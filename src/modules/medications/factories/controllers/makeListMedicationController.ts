import { ListMedicationController } from '@/modules/medications/controllers/ListMedicationController';
import { makeListMedicationService } from '@/modules/medications/factories/services/makeListMedicationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListMedicationController() {
  const listMedicationService = makeListMedicationService();
  return ExpressControllerAdapter(new ListMedicationController(listMedicationService));
}
