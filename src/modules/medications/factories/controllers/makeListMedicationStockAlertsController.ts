import { ListMedicationStockAlertsController } from '@/modules/medications/controllers/ListMedicationStockAlertsController';
import { makeListMedicationStockAlertsService } from '@/modules/medications/factories/services/makeListMedicationStockAlertsService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListMedicationStockAlertsController() {
  const listMedicationStockAlertsService = makeListMedicationStockAlertsService();
  return ExpressControllerAdapter(new ListMedicationStockAlertsController(listMedicationStockAlertsService));
}
