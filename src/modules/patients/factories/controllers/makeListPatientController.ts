import { ListPatientController } from '@/modules/patients/controllers/ListPatientController';
import { makeListPatientService } from '@/modules/patients/factories/services/makeListPatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListPatientController() {
  const listPatientService = makeListPatientService();
  return ExpressControllerAdapter(new ListPatientController(listPatientService));
}
