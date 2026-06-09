import { AddChronicConditionPatientController } from '@/modules/patients/controllers/AddChronicConditionPatientController';
import { makeAddChronicConditionPatientService } from '@/modules/patients/factories/services/makeAddChronicConditionPatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAddChronicConditionPatientController() {
  const addChronicConditionPatientService = makeAddChronicConditionPatientService();
  return ExpressControllerAdapter(new AddChronicConditionPatientController(addChronicConditionPatientService));
}
