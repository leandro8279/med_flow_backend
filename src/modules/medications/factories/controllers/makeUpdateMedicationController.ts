import { UpdateMedicationController } from '@/modules/medications/controllers/UpdateMedicationController';
import { makeUpdateMedicationService } from '@/modules/medications/factories/services/makeUpdateMedicationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeUpdateMedicationController() {
  const updateMedicationService = makeUpdateMedicationService();
  return ExpressControllerAdapter(new UpdateMedicationController(updateMedicationService));
}
