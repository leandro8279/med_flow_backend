import { Appointment } from '@/modules/appointments/entities/Appointment';
import { Role } from '@/modules/users/entities/User';

export namespace IGetAppointmentByIdService {
  export type Params = {
    role: Role;
    userId: string;
    appointmentId: string;
  };
  export type Response = Appointment;
}

export interface IGetAppointmentByIdService {
  execute(params: IGetAppointmentByIdService.Params): Promise<IGetAppointmentByIdService.Response>;
}
