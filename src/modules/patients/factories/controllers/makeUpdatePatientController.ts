import { UpdatePatientController } from '@/modules/patients/controllers/UpdatePatientController';
import { makeUpdatePatientService } from '@/modules/patients/factories/services/makeUpdatePatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeUpdatePatientController() {
  const updatePatientService = makeUpdatePatientService();
  return ExpressControllerAdapter(new UpdatePatientController(updatePatientService));
}
