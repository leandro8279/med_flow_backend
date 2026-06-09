import {
    AddAllergyPatientController
} from '@/modules/patients/controllers/AddAllergyPatientController';
import {
    makeAddAllergyPatientService
} from '@/modules/patients/factories/services/makeAddAllergyPatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAddAllergyPatientController() {
  const addAllergyPatientService = makeAddAllergyPatientService();
  return ExpressControllerAdapter(new AddAllergyPatientController(addAllergyPatientService));
}
