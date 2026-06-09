import { CreateMedicationController } from '@/modules/medications/controllers/CreateMedicationController';
import { makeCreateMedicationService } from '@/modules/medications/factories/services/makeCreateMedicationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateMedicationController() {
  const createMedicationService = makeCreateMedicationService();
  return ExpressControllerAdapter(new CreateMedicationController(createMedicationService));
}
