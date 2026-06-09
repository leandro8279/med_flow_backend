import { CancelAppointmentController } from '@/modules/appointments/controllers/CancelAppointmentController';
import { makeCancelAppointmentService } from '@/modules/appointments/factories/services/makeCancelAppointmentService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCancelAppointmentController() {
  const cancelAppointmentService = makeCancelAppointmentService();
  return ExpressControllerAdapter(new CancelAppointmentController(cancelAppointmentService));
}
