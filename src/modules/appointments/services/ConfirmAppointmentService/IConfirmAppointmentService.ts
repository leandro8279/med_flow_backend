import { Appointment } from '@/modules/appointments/entities/Appointment';

export namespace IConfirmAppointmentService {
  export type Params = {
    appointmentId: string;
  };
  export type Response = Appointment;
}

export interface IConfirmAppointmentService {
  execute(params: IConfirmAppointmentService.Params): Promise<IConfirmAppointmentService.Response>;
}
