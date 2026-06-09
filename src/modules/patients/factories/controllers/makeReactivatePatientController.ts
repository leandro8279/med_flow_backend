import {
    ReactivatePatientController
} from '@/modules/patients/controllers/ReactivatePatientController';
import {
    makeReactivatePatientService
} from '@/modules/patients/factories/services/makeReactivatePatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeReactivatePatientController() {
  const reactivatePatientService = makeReactivatePatientService();
  return ExpressControllerAdapter(new ReactivatePatientController(reactivatePatientService));
}
