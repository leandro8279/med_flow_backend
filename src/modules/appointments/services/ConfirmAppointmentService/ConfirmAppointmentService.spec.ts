import { Appointment, AppointmentStatus, AppointmentType } from '@/modules/appointments/entities/Appointment';
import {
  AppointmentsRepository,
  IAppointmentsRepository,
} from '@/modules/appointments/repositories/AppointmentsRepository';
import { Patient, Gender } from '@/modules/patients/entities/Patient';
import { User } from '@/modules/users/entities/User';

import { NotFoundError } from '@/shared/errors/AppError';
import { BullMQProvider, IQueueProvider } from '@/shared/infra/events';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { IConfirmAppointmentService } from './IConfirmAppointmentService';
import { ConfirmAppointmentService } from './ConfirmAppointmentService';

// ── Factories ───────────────────────────────────────────────────────────────

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'uuid-doctor-001',
    name: 'Dr. Pedro Lima',
    cpf: '11122233396',
    email: 'pedro@hospital.com',
    passwordHash: 'hashed',
    role: 'DOCTOR',
    isActive: true,
    isBlocked: false,
    blockedUntil: null,
    failedLoginCount: 0,
    lastLoginAt: null,
    crm: null,
    crmState: null,
    crmExpiresAt: null,
    coren: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    deletedAt: null,
    ...overrides,
  };
}

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 'uuid-patient-001',
    medicalRecordNumber: 'MRN-0001',
    userId: null,
    user: null,
    name: 'Ana Santos',
    cpf: '46140420075',
    birthDate: new Date('1990-05-15'),
    gender: Gender.FEMALE,
    phone: null,
    email: null,
    address: null,
    bloodType: null,
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

function makeAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 'uuid-appt-001',
    patientId: 'uuid-patient-001',
    patient: makePatient(),
    doctorId: 'uuid-doctor-001',
    doctor: makeUser(),
    scheduledAt: dayjs().add(1, 'day').toDate(),
    durationMinutes: 30,
    status: AppointmentStatus.SCHEDULED,
    type: AppointmentType.REGULAR,
    parentAppointmentId: null,
    parentAppointment: null,
    returnVisits: [],
    reason: 'Consulta de rotina',
    notes: null,
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: null,
    rescheduledCount: 0,
    confirmedAt: null,
    idempotencyKey: null,
    waitListEntries: [],
    appointmentNotifications: [],
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IConfirmAppointmentService.Params> = {},
): IConfirmAppointmentService.Params => ({
  appointmentId: 'uuid-appt-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ConfirmAppointmentService', () => {
  let appointmentsRepository: IAppointmentsRepository;
  let queueProvider: IQueueProvider;
  let service: IConfirmAppointmentService;

  beforeEach(() => {
    vi.restoreAllMocks();

    appointmentsRepository = new AppointmentsRepository();
    queueProvider = new BullMQProvider();

    service = new ConfirmAppointmentService(appointmentsRepository, queueProvider);
  });

  // ── Caso feliz ─────────────────────────────────────────────────────────────
  describe('quando o agendamento existe', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'update').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CONFIRMED, confirmedAt: new Date() }),
      );
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve retornar o agendamento confirmado', async () => {
      const result = await service.execute(makeParams());

      expect(result.status).toBe(AppointmentStatus.CONFIRMED);
    });

    it('deve atualizar o status para CONFIRMED e setar confirmedAt', async () => {
      await service.execute(makeParams());

      expect(appointmentsRepository.update).toHaveBeenCalledWith(
        'uuid-appt-001',
        expect.objectContaining({
          status: AppointmentStatus.CONFIRMED,
          confirmedAt: expect.any(Date),
        }),
      );
    });

    it('deve publicar o evento appointment.confirmed com os dados corretos', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'appointment.confirmed',
        expect.objectContaining({
          appointmentId: expect.any(String),
          patientId: 'uuid-patient-001',
          doctorId: 'uuid-doctor-001',
          scheduledAt: expect.any(Date),
        }),
      );
    });

    it('deve chamar update antes de publicar o evento', async () => {
      const order: string[] = [];
      vi.spyOn(appointmentsRepository, 'update').mockImplementation(async () => {
        order.push('update');
        return makeAppointment({ status: AppointmentStatus.CONFIRMED, confirmedAt: new Date() });
      });
      vi.spyOn(queueProvider, 'publish').mockImplementation(async () => {
        order.push('publish');
        return true;
      });

      await service.execute(makeParams());

      expect(order[0]).toBe('update');
      expect(order[1]).toBe('publish');
    });

    it('deve buscar pelo appointmentId fornecido nos params', async () => {
      await service.execute(makeParams({ appointmentId: 'outro-id-999' }));

      expect(appointmentsRepository.findById).toHaveBeenCalledWith('outro-id-999');
    });

    it('deve chamar update apenas uma vez', async () => {
      await service.execute(makeParams());

      expect(appointmentsRepository.update).toHaveBeenCalledTimes(1);
    });
  });

  // ── Agendamento não encontrado ─────────────────────────────────────────────
  describe('quando o agendamento não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve chamar update quando o agendamento não existe', async () => {
      vi.spyOn(appointmentsRepository, 'update').mockResolvedValue(makeAppointment());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(appointmentsRepository.update).not.toHaveBeenCalled();
    });

    it('não deve publicar evento quando o agendamento não existe', async () => {
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(queueProvider.publish).not.toHaveBeenCalled();
    });
  });
});
