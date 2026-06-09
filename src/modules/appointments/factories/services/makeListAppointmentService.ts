import { makeAppointmentsRepository } from '@/modules/appointments/factories/repositories';
import {
  IListAppointmentService,
  ListAppointmentService,
} from '@/modules/appointments/services/ListAppointmentService';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';

export function makeListAppointmentService(): IListAppointmentService {
  return new ListAppointmentService(makePatientsRepository(), makeAppointmentsRepository());
}
