import { GetPatientByIdController } from '@/modules/patients/controllers/GetPatientByIdController';
import { makeGetPatientByIdService } from '@/modules/patients/factories/services/makeGetPatientByIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetPatientByIdController() {
  const getPatientByIdService = makeGetPatientByIdService();
  return ExpressControllerAdapter(new GetPatientByIdController(getPatientByIdService));
}
