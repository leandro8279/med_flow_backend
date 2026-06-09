import { CreateAppointmentController } from '@/modules/appointments/controllers/CreateAppointmentController';
import { makeCreateAppointmentService } from '@/modules/appointments/factories/services/makeCreateAppointmentService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateAppointmentController() {
  const createAppointmentService = makeCreateAppointmentService();
  return ExpressControllerAdapter(new CreateAppointmentController(createAppointmentService));
}
