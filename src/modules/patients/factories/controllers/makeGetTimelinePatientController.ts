import {
    GetTimelinePatientController
} from '@/modules/patients/controllers/GetTimelinePatientController';
import {
    makeGetTimelinePatientService
} from '@/modules/patients/factories/services/makeGetTimelinePatientService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetTimelinePatientController() {
  const getTimelinePatientService = makeGetTimelinePatientService();
  return ExpressControllerAdapter(new GetTimelinePatientController(getTimelinePatientService));
}
