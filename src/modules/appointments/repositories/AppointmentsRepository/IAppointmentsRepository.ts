import { Appointment, AppointmentStatus, AppointmentType } from '@/modules/appointments/entities/Appointment';

export interface IAppointmentsRepository {
  create(params: IAppointmentsRepository.Params): Promise<IAppointmentsRepository.Result>;
  findById(id: string): Promise<IAppointmentsRepository.Result | null>;
  listByPatientId(patientId: string): Promise<IAppointmentsRepository.Result[]>;
  list(
    params: IAppointmentsRepository.ListParams,
  ): Promise<{ appointments: IAppointmentsRepository.Result[]; total: number }>;
  findDoctorAppointmentsAt(
    doctorId: string,
    scheduledAt: Date,
    excludeId?: string,
  ): Promise<IAppointmentsRepository.Result | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<IAppointmentsRepository.Result | null>;
  findPatientSameDayDoctor(
    patientId: string,
    doctorId: string,
    scheduledAt: Date,
  ): Promise<IAppointmentsRepository.Result | null>;
  update(id: string, params: IAppointmentsRepository.UpdateParams): Promise<IAppointmentsRepository.Result>;
  delete(id: string): Promise<void>;
  countPatientReschedulesThisMonth(patientId: string): Promise<number>;
  cancel(params: IAppointmentsRepository.CancelParams): Promise<IAppointmentsRepository.Result>;
}

export namespace IAppointmentsRepository {
  export type Params = {
    reason: string;
    doctorId: string;
    scheduledAt: Date;
    patientId: string;
    type: AppointmentType;
    idempotencyKey?: string;
    durationMinutes: number;
    parentAppointmentId: string;
    rescheduledCount?: number;
  };

  export type CancelParams = {
    reason: string;
    cancelledBy: string;
    appointmentId: string;
  };

  export type ListParams = {
    to?: Date;
    from?: Date;
    page: number;
    limit: number;
    doctorId?: string;
    patientId?: string;
    status?: AppointmentStatus;
    sort?: Record<string, 'ASC' | 'DESC'>;
  };

  export type Result = Appointment;

  export type UpdateParams = Partial<Appointment>;
}
