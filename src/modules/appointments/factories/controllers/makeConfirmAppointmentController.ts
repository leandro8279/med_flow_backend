import { ConfirmAppointmentController } from '@/modules/appointments/controllers/ConfirmAppointmentController';
import { makeConfirmAppointmentService } from '@/modules/appointments/factories/services/makeConfirmAppointmentService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeConfirmAppointmentController() {
  const confirmAppointmentService = makeConfirmAppointmentService();
  return ExpressControllerAdapter(new ConfirmAppointmentController(confirmAppointmentService));
}
