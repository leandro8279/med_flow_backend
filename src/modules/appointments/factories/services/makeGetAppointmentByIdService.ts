import { makeAppointmentsRepository } from '@/modules/appointments/factories/repositories';
import {
  GetAppointmentByIdService,
  IGetAppointmentByIdService,
} from '@/modules/appointments/services/GetAppointmentByIdService';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';

export function makeGetAppointmentByIdService(): IGetAppointmentByIdService {
  return new GetAppointmentByIdService(makeAppointmentsRepository(), makePatientsRepository());
}
