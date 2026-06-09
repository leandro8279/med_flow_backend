import { ListMedicationController } from '@/modules/pharmacies/controllers/ListMedicationController';
import { makeListMedicationService } from '@/modules/pharmacies/factories/services/makeListMedicationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListMedicationController() {
  const listMedicationService = makeListMedicationService();
  return ExpressControllerAdapter(new ListMedicationController(listMedicationService));
}
