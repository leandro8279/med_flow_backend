import { Appointment } from '@/modules/appointments/entities/Appointment';

export namespace IRescheduleAppointmentService {
  export type Params = {
    reason?: string;
    scheduledAt: string;
    appointmentId: string;
    rescheduledBy: string;
    durationMinutes?: number;
  };
  export type Response = {
    original: Appointment;
    rescheduled: Appointment;
  };
}

export interface IRescheduleAppointmentService {
  execute(params: IRescheduleAppointmentService.Params): Promise<IRescheduleAppointmentService.Response>;
}
