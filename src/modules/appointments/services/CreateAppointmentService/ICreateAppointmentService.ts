import { Appointment, AppointmentType } from '@/modules/appointments/entities/Appointment';

export namespace ICreateAppointmentService {
  export type Params = {
    reason?: string;
    patientId: string;
    doctorId: string;
    scheduledAt: string;
    type: AppointmentType;
    idempotencyKey: string;
    durationMinutes: number;
    parentAppointmentId?: string;
  };
  export type Response = Appointment;
}

export interface ICreateAppointmentService {
  execute(params: ICreateAppointmentService.Params): Promise<ICreateAppointmentService.Response>;
}
