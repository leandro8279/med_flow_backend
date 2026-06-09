import { appointmentConfig } from '@/config/appointment';

import { AppointmentStatus } from '@/modules/appointments/entities/Appointment';
import { IAppointmentsRepository } from '@/modules/appointments/repositories';
import { ILeaveRepository, IStaffRepository } from '@/modules/human-resources/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import dayjs from 'dayjs';

import { IRescheduleAppointmentService } from './IRescheduleAppointmentService';

export class RescheduleAppointmentService implements IRescheduleAppointmentService {
  constructor(
    private readonly appointmentsRepository: IAppointmentsRepository,
    private readonly staffRepository: IStaffRepository,
    private readonly leaveRepository: ILeaveRepository,
    private readonly queueProvider: IQueueProvider,
  ) {}

  public async execute(params: IRescheduleAppointmentService.Params): Promise<IRescheduleAppointmentService.Response> {
    const appointment = await this.appointmentsRepository.findById(params.appointmentId);

    if (!appointment) {
      throw new NotFoundError('APPOINTMENT_NOT_FOUND', 'Agendamento não encontrado');
    }

    if (appointment.status === AppointmentStatus.CANCELLED || appointment.status === AppointmentStatus.COMPLETED) {
      throw new BusinessRuleError(
        'APPOINTMENT_NOT_RESCHEDULABLE',
        'Apenas consultas agendadas ou confirmadas podem ser reagendadas',
      );
    }

    const monthlyCount = await this.appointmentsRepository.countPatientReschedulesThisMonth(appointment.patientId);
    if (monthlyCount >= appointmentConfig.MAX_RESCHEDULE_PER_MONTH) {
      throw new BusinessRuleError(
        'RESCHEDULE_LIMIT_EXCEEDED',
        `Limite de ${appointmentConfig.MAX_RESCHEDULE_PER_MONTH} reagendamentos por mês atingido`,
      );
    }

    const newDate = dayjs(params.scheduledAt);
    if (!newDate.isValid()) {
      throw new BusinessRuleError('INVALID_DATE', 'Data de reagendamento inválida');
    }

    const minAdvance = dayjs().add(appointmentConfig.MIN_ADVANCE_HOURS, 'hour');
    if (newDate.isBefore(minAdvance)) {
      throw new BusinessRuleError(
        'INSUFFICIENT_ADVANCE_NOTICE',
        `Reagendamento deve ser feito com pelo menos ${appointmentConfig.MIN_ADVANCE_HOURS} horas de antecedência`,
      );
    }

    const conflict = await this.appointmentsRepository.findDoctorAppointmentsAt(
      appointment.doctorId,
      newDate.toDate(),
      appointment.id,
    );
    if (conflict) {
      throw new BusinessRuleError('DOCTOR_SCHEDULE_CONFLICT', 'Médico já possui consulta neste horário');
    }

    const doctorStaff = await this.staffRepository.findByUserId(appointment.doctorId);
    if (doctorStaff) {
      const leave = await this.leaveRepository.findByStaffIdFilters({
        staffId: doctorStaff.id,
        scheduledAt: newDate.toDate(),
      });
      if (leave) {
        throw new BusinessRuleError(
          'DOCTOR_ON_LEAVE',
          `Médico está de ${leave.type.toLowerCase().replace('_', ' ')} nesta data`,
        );
      }
    }

    await this.appointmentsRepository.cancel({
      appointmentId: appointment.id,
      cancelledBy: params.rescheduledBy,
      reason: params.reason ?? 'Reagendamento',
    });

    const rescheduled = await this.appointmentsRepository.create({
      type: appointment.type,
      scheduledAt: newDate.toDate(),
      doctorId: appointment.doctorId,
      patientId: appointment.patientId,
      reason: params.reason ?? appointment.reason ?? undefined,
      durationMinutes: params.durationMinutes ?? appointment.durationMinutes,
      parentAppointmentId: appointment.parentAppointmentId ?? undefined,
      rescheduledCount: (appointment.rescheduledCount ?? 0) + 1,
    });

    await this.queueProvider.publish('appointment.rescheduled', {
      doctorId: appointment.doctorId,
      newAppointmentId: rescheduled.id,
      patientId: appointment.patientId,
      originalAppointmentId: appointment.id,
      newScheduledAt: newDate.toISOString(),
    });

    return { original: appointment, rescheduled };
  }
}
