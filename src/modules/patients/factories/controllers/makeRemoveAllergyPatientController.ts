import {
    RemoveAllergyPatientController
} from '@/modules/patients/controllers/RemoveAllergyPatientController';
import {
    makeRemoveAllergyPatientService
} from '@/modules/patients/factories/services/makeRemoveAllergyPatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeRemoveAllergyPatientController() {
  const removeAllergyPatientService = makeRemoveAllergyPatientService();
  return ExpressControllerAdapter(new RemoveAllergyPatientController(removeAllergyPatientService));
}
