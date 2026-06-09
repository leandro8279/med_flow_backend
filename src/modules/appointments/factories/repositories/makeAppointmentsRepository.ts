import { IAppointmentsRepository, AppointmentsRepository } from '@/modules/appointments/repositories';

export function makeAppointmentsRepository(): IAppointmentsRepository {
  return new AppointmentsRepository();
}
