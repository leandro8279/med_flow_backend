import { ListMedicationAlertsServiceController } from '@/modules/pharmacies/controllers/ListMedicationAlertsServiceController';
import { makeListMedicationAlertsServiceService } from '@/modules/pharmacies/factories/services/makeListMedicationAlertsServiceService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListMedicationAlertsServiceController() {
  const listMedicationAlertsServiceService = makeListMedicationAlertsServiceService();
  return ExpressControllerAdapter(new ListMedicationAlertsServiceController(listMedicationAlertsServiceService));
}
