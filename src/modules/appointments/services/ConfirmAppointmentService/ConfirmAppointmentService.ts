import { AppointmentStatus } from '@/modules/appointments/entities/Appointment';
import { IAppointmentsRepository } from '@/modules/appointments/repositories';

import { NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import { IConfirmAppointmentService } from './IConfirmAppointmentService';

export class ConfirmAppointmentService implements IConfirmAppointmentService {
  constructor(
    private readonly appointmentsRepository: IAppointmentsRepository,
    private readonly queueProvider: IQueueProvider,
  ) {}

  public async execute(params: IConfirmAppointmentService.Params): Promise<IConfirmAppointmentService.Response> {
    const appointment = await this.appointmentsRepository.findById(params.appointmentId);

    if (!appointment) {
      throw new NotFoundError('APPOINTMENT_NOT_FOUND', 'Agendamento não encontrado');
    }

    const confirmed = await this.appointmentsRepository.update(appointment.id, {
      confirmedAt: new Date(),
      status: AppointmentStatus.CONFIRMED,
    });

    await this.queueProvider.publish('appointment.confirmed', {
      appointmentId: confirmed.id,
      patientId: confirmed.patientId,
      doctorId: confirmed.doctorId,
      scheduledAt: confirmed.scheduledAt,
    });

    return confirmed;
  }
}
