import { appointmentConfig } from '@/config/appointment';

import { AppointmentStatus } from '@/modules/appointments/entities/Appointment';
import { IAppointmentsRepository, IWaitListEntriesRepository } from '@/modules/appointments/repositories';
import { IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import dayjs from 'dayjs';

import { ICancelAppointmentService } from './ICancelAppointmentService';

export class CancelAppointmentService implements ICancelAppointmentService {
  constructor(
    private readonly appointmentsRepository: IAppointmentsRepository,
    private readonly waitListEntriesRepository: IWaitListEntriesRepository,
    private readonly auditLogsRepository: IAuditLogsRepository,
    private readonly queueProvider: IQueueProvider,
  ) {}

  public async execute(params: ICancelAppointmentService.Params): Promise<ICancelAppointmentService.Response> {
    const appointment = await this.appointmentsRepository.findById(params.appointmentId);

    if (!appointment) {
      throw new NotFoundError('APPOINTMENT_NOT_FOUND', 'Agendamento não encontrado');
    }

    if (appointment.status === AppointmentStatus.CANCELLED) {
      throw new BusinessRuleError('ALREADY_CANCELLED', 'Esta consulta já foi cancelada');
    }

    if (appointment.status === AppointmentStatus.COMPLETED) {
      throw new BusinessRuleError('APPOINTMENT_COMPLETED', 'Não é possível cancelar uma consulta já realizada');
    }

    const hoursUntil = dayjs(appointment.scheduledAt).diff(dayjs(), 'hour');
    const isLateCancellation = hoursUntil < appointmentConfig.FREE_CANCEL_HOURS;

    const cancelled = await this.appointmentsRepository.cancel({
      reason: params.reason,
      cancelledBy: params.cancelledBy,
      appointmentId: params.appointmentId,
    });

    if (isLateCancellation) {
      await this.auditLogsRepository.create({
        userId: params.cancelledBy,
        action: 'LATE_CANCELLATION',
        resource: 'appointment',
        resourceId: params.appointmentId,
        details: { hoursUntil, reason: params.reason },
      });
    }

    if (params.addToWaitList !== false) {
      const waitList = await this.waitListEntriesRepository.listByDoctorId(appointment.doctorId);
      for (const entry of waitList) {
        await this.queueProvider.publish('appointment.slot_available', {
          waitListEntryId: entry.id,
          patientId: entry.patientId,
          doctorId: appointment.doctorId,
          availableAt: appointment.scheduledAt,
        });
      }
    }

    await this.queueProvider.publish('appointment.cancelled', {
      appointmentId: cancelled.id,
      patientId: cancelled.patientId,
      isLateCancellation,
    });

    return { appointment: cancelled, isLateCancellation };
  }
}
