import { RescheduleAppointmentController } from '@/modules/appointments/controllers/RescheduleAppointmentController';
import { makeRescheduleAppointmentService } from '@/modules/appointments/factories/services/makeRescheduleAppointmentService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeRescheduleAppointmentController() {
  const rescheduleAppointmentService = makeRescheduleAppointmentService();
  return ExpressControllerAdapter(new RescheduleAppointmentController(rescheduleAppointmentService));
}
