import { GetMedicationByIdController } from '@/modules/medications/controllers/GetMedicationByIdController';
import { makeGetMedicationByIdService } from '@/modules/medications/factories/services/makeGetMedicationByIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetMedicationByIdController() {
  const getMedicationByIdService = makeGetMedicationByIdService();
  return ExpressControllerAdapter(new GetMedicationByIdController(getMedicationByIdService));
}
