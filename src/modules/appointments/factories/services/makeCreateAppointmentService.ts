import { makeAppointmentsRepository } from '@/modules/appointments/factories/repositories';
import { makeQueueProvider } from '@/modules/appointments/factories/providers/makeQueueProvider';
import {
  CreateAppointmentService,
  ICreateAppointmentService,
} from '@/modules/appointments/services/CreateAppointmentService';
import { makeLeaveRepository, makeStaffRepository } from '@/modules/human-resources/factories/repositories';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import { makeUsersRepository } from '@/modules/users/factories/repositories';

export function makeCreateAppointmentService(): ICreateAppointmentService {
  return new CreateAppointmentService(
    makeAppointmentsRepository(),
    makePatientsRepository(),
    makeUsersRepository(),
    makeStaffRepository(),
    makeLeaveRepository(),
    makeQueueProvider(),
  );
}
