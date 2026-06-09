import { CreatePatientController } from '@/modules/patients/controllers/CreatePatientController';
import { makeCreatePatientService } from '@/modules/patients/factories/services/makeCreatePatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreatePatientController() {
  const createPatientService = makeCreatePatientService();
  return ExpressControllerAdapter(new CreatePatientController(createPatientService));
}
