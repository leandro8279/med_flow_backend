import { DeletePatientController } from '@/modules/patients/controllers/DeletePatientController';
import { makeDeletePatientService } from '@/modules/patients/factories/services/makeDeletePatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeDeletePatientController() {
  const deletePatientService = makeDeletePatientService();
  return ExpressControllerAdapter(new DeletePatientController(deletePatientService));
}
