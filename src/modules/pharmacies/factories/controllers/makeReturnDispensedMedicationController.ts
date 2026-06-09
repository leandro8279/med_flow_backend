import { ReturnDispensedMedicationController } from '@/modules/pharmacies/controllers/ReturnDispensedMedicationController';
import { makeReturnDispensedMedicationService } from '@/modules/pharmacies/factories/services/makeReturnDispensedMedicationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeReturnDispensedMedicationController() {
  const returnDispensedMedicationService = makeReturnDispensedMedicationService();
  return ExpressControllerAdapter(new ReturnDispensedMedicationController(returnDispensedMedicationService));
}
