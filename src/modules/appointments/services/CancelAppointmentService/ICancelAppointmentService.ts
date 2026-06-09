import { Appointment } from '@/modules/appointments/entities/Appointment';

export namespace ICancelAppointmentService {
  export type Params = {
    appointmentId: string;
    cancelledBy: string;
    reason: string;
    addToWaitList: boolean;
  };
  export type Response = {
    appointment: Appointment;
    isLateCancellation: boolean;
  };
}

export interface ICancelAppointmentService {
  execute(params: ICancelAppointmentService.Params): Promise<ICancelAppointmentService.Response>;
}
