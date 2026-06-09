import { ListAppointmentController } from '@/modules/appointments/controllers/ListAppointmentController';
import { makeListAppointmentService } from '@/modules/appointments/factories/services/makeListAppointmentService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListAppointmentController() {
  const listAppointmentService = makeListAppointmentService();
  return ExpressControllerAdapter(new ListAppointmentController(listAppointmentService));
}
