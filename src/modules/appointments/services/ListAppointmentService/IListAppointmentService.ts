import { Appointment, AppointmentStatus } from '@/modules/appointments/entities/Appointment';
import { Role } from '@/modules/users/entities/User';

export namespace IListAppointmentService {
  export type Params = {
    to?: string;
    role: Role;
    page: number;
    limit: number;
    from?: string;
    userId: string;
    sort?: string;
    doctorId?: string;
    patientId?: string;
    status?: AppointmentStatus;
  };
  export type Response = { appointments: Appointment[]; total: number };
}

export interface IListAppointmentService {
  execute(params: IListAppointmentService.Params): Promise<IListAppointmentService.Response>;
}
