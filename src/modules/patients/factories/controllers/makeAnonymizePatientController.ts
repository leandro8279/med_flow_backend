import { AnonymizePatientController } from '@/modules/patients/controllers/AnonymizePatientController';
import { makeAnonymizePatientService } from '@/modules/patients/factories/services/makeAnonymizePatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAnonymizePatientController() {
  const anonymizePatientService = makeAnonymizePatientService();
  return ExpressControllerAdapter(new AnonymizePatientController(anonymizePatientService));
}
