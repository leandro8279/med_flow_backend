import { makeAppointmentsRepository } from '@/modules/appointments/factories/repositories';
import { makeQueueProvider } from '@/modules/appointments/factories/providers/makeQueueProvider';
import {
  ConfirmAppointmentService,
  IConfirmAppointmentService,
} from '@/modules/appointments/services/ConfirmAppointmentService';

export function makeConfirmAppointmentService(): IConfirmAppointmentService {
  return new ConfirmAppointmentService(
    makeAppointmentsRepository(),
    makeQueueProvider(),
  );
}
