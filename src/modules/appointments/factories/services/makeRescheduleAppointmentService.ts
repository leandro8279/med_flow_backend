import { makeAppointmentsRepository } from '@/modules/appointments/factories/repositories';
import { makeQueueProvider } from '@/modules/appointments/factories/providers/makeQueueProvider';
import {
  IRescheduleAppointmentService,
  RescheduleAppointmentService,
} from '@/modules/appointments/services/RescheduleAppointmentService';
import { makeLeaveRepository, makeStaffRepository } from '@/modules/human-resources/factories/repositories';

export function makeRescheduleAppointmentService(): IRescheduleAppointmentService {
  return new RescheduleAppointmentService(
    makeAppointmentsRepository(),
    makeStaffRepository(),
    makeLeaveRepository(),
    makeQueueProvider(),
  );
}
