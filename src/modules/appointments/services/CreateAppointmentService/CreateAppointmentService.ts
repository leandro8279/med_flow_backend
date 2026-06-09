import { appointmentConfig } from '@/config/appointment';

import { AppointmentType } from '@/modules/appointments/entities/Appointment';
import { IAppointmentsRepository } from '@/modules/appointments/repositories';
import { ILeaveRepository, IStaffRepository } from '@/modules/human-resources/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';
import { IUsersRepository } from '@/modules/users/repositories';

import { BusinessRuleError, ConflictError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import dayjs from 'dayjs';

import { ICreateAppointmentService } from './ICreateAppointmentService';

export class CreateAppointmentService implements ICreateAppointmentService {
  constructor(
    private readonly appointmentsRepository: IAppointmentsRepository,
    private readonly patientsRepository: IPatientsRepository,
    private readonly usersRepository: IUsersRepository,
    private readonly staffRepository: IStaffRepository,
    private readonly leaveRepository: ILeaveRepository,
    private readonly queueProvider: IQueueProvider,
  ) {}

  public async execute(params: ICreateAppointmentService.Params): Promise<ICreateAppointmentService.Response> {
    if (params.idempotencyKey) {
      const existing = await this.appointmentsRepository.findByIdempotencyKey(params.idempotencyKey);

      if (existing) return existing;
    }

    const patient = await this.patientsRepository.findById(params.patientId);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    const doctor = await this.usersRepository.findById(params.doctorId);

    if (!doctor) {
      throw new NotFoundError('DOCTOR_NOT_FOUND', 'Doutor não encontrado');
    }

    if (doctor.role !== 'DOCTOR') {
      throw new BusinessRuleError('INVALID_DOCTOR', 'O profissional não é médico');
    }

    if (doctor.crm && doctor.crmExpiresAt && dayjs().isAfter(dayjs(doctor.crmExpiresAt))) {
      throw new BusinessRuleError('DOCTOR_CRM_EXPIRED', 'CRM do médico expirado. Atendimentos bloqueados.');
    }

    if (patient.isDeceased) {
      throw new BusinessRuleError('PATIENT_DECEASED', 'Paciente falecido não pode ter consultas agendadas');
    }

    const scheduledAt = dayjs(params.scheduledAt);
    if (!scheduledAt.isValid()) {
      throw new BusinessRuleError('INVALID_DATE', 'Data de agendamento inválida');
    }

    const minAdvanceTime = dayjs().add(appointmentConfig.MIN_ADVANCE_HOURS, 'hour');
    if (scheduledAt.isBefore(minAdvanceTime)) {
      throw new BusinessRuleError(
        'INSUFFICIENT_ADVANCE_NOTICE',
        `Agendamento deve ser feito com pelo menos ${appointmentConfig.MIN_ADVANCE_HOURS} horas de antecedência`,
      );
    }

    const duration = params.durationMinutes ?? 30;
    if (duration < appointmentConfig.MIN_DURATION_MINUTES) {
      throw new BusinessRuleError(
        'MIN_DURATION_VIOLATION',
        `Duração mínima de consulta é ${appointmentConfig.MIN_DURATION_MINUTES} minutos`,
      );
    }

    const doctorStaff = await this.staffRepository.findByUserId(doctor.id);
    if (doctorStaff) {
      const leave = await this.leaveRepository.findByStaffIdFilters({
        staffId: doctorStaff.id,
        scheduledAt: scheduledAt.toDate(),
      });

      if (leave) {
        throw new BusinessRuleError(
          'DOCTOR_ON_LEAVE',
          `Médico está de ${leave.type.toLowerCase().replace('_', ' ')} nesta data e não pode ser agendado`,
        );
      }
    }

    const conflict = await this.appointmentsRepository.findDoctorAppointmentsAt(doctor.id, scheduledAt.toDate());

    if (conflict) {
      throw new ConflictError('DOCTOR_SCHEDULE_CONFLICT', 'Médico já possui consulta neste horário');
    }

    const sameDayConflict = await this.appointmentsRepository.findPatientSameDayDoctor(
      patient.id,
      doctor.id,
      scheduledAt.toDate(),
    );

    if (sameDayConflict) {
      throw new ConflictError('PATIENT_SAME_DAY_CONFLICT', 'Paciente já possui consulta com este médico neste dia');
    }

    const appointment = await this.appointmentsRepository.create({
      reason: params.reason,
      doctorId: params.doctorId,
      durationMinutes: duration,
      patientId: params.patientId,
      scheduledAt: scheduledAt.toDate(),
      type: params.type ?? AppointmentType.REGULAR,
      parentAppointmentId: params.parentAppointmentId,
      idempotencyKey: params.idempotencyKey,
    });

    await this.queueProvider.publish('appointment.created', {
      patientId: params.patientId,
      doctorId: params.doctorId,
      appointmentId: appointment.id,
      scheduledAt: scheduledAt.toISOString(),
    });

    return appointment;
  }
}
