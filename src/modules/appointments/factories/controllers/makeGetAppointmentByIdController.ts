import { GetAppointmentByIdController } from '@/modules/appointments/controllers/GetAppointmentByIdController';
import { makeGetAppointmentByIdService } from '@/modules/appointments/factories/services/makeGetAppointmentByIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetAppointmentByIdController() {
  const getAppointmentByIdService = makeGetAppointmentByIdService();
  return ExpressControllerAdapter(new GetAppointmentByIdController(getAppointmentByIdService));
}
