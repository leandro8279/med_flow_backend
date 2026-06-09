import {
    GetHistoryPatientController
} from '@/modules/patients/controllers/GetHistoryPatientController';
import {
    makeGetHistoryPatientService
} from '@/modules/patients/factories/services/makeGetHistoryPatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetHistoryPatientController() {
  const getHistoryPatientService = makeGetHistoryPatientService();
  return ExpressControllerAdapter(new GetHistoryPatientController(getHistoryPatientService));
}
