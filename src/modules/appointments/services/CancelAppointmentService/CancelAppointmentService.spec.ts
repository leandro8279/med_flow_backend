import { appointmentConfig } from '@/config/appointment';

import { Appointment, AppointmentStatus, AppointmentType } from '@/modules/appointments/entities/Appointment';
import { WaitListEntry, WaitListStatus } from '@/modules/appointments/entities/WaitListEntry';
import {
  AppointmentsRepository,
  IAppointmentsRepository,
} from '@/modules/appointments/repositories/AppointmentsRepository';
import {
  IWaitListEntriesRepository,
  WaitListEntriesRepository,
} from '@/modules/appointments/repositories/WaitListEntriesRepository';
import { IAuditLogsRepository, AuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { Patient, Gender } from '@/modules/patients/entities/Patient';
import { User } from '@/modules/users/entities/User';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { BullMQProvider, IQueueProvider } from '@/shared/infra/events';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { ICancelAppointmentService } from './ICancelAppointmentService';
import { CancelAppointmentService } from './CancelAppointmentService';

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
    scheduledAt: dayjs().add(appointmentConfig.FREE_CANCEL_HOURS + 2, 'hour').toDate(),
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

function makeWaitListEntry(overrides: Partial<WaitListEntry> = {}): WaitListEntry {
  return {
    id: 'uuid-wl-001',
    patientId: 'uuid-patient-002',
    patient: makePatient({ id: 'uuid-patient-002' }),
    doctorId: 'uuid-doctor-001',
    preferredDate: null,
    cancelledAppointmentId: null,
    cancelledAppointment: null,
    status: WaitListStatus.WAITING,
    notifiedAt: null,
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<ICancelAppointmentService.Params> = {}): ICancelAppointmentService.Params => ({
  appointmentId: 'uuid-appt-001',
  cancelledBy: 'uuid-user-001',
  reason: 'Paciente solicitou cancelamento',
  addToWaitList: true,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CancelAppointmentService', () => {
  let appointmentsRepository: IAppointmentsRepository;
  let waitListEntriesRepository: IWaitListEntriesRepository;
  let auditLogsRepository: IAuditLogsRepository;
  let queueProvider: IQueueProvider;
  let service: ICancelAppointmentService;

  beforeEach(() => {
    vi.restoreAllMocks();

    appointmentsRepository = new AppointmentsRepository();
    waitListEntriesRepository = new WaitListEntriesRepository();
    auditLogsRepository = new AuditLogsRepository();
    queueProvider = new BullMQProvider();

    service = new CancelAppointmentService(
      appointmentsRepository,
      waitListEntriesRepository,
      auditLogsRepository,
      queueProvider,
    );
  });

  // ── Caso feliz ─────────────────────────────────────────────────────────────
  describe('quando o cancelamento é válido e antecipado', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'cancel').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([]);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve retornar o agendamento cancelado e isLateCancellation false', async () => {
      const result = await service.execute(makeParams());

      expect(result.appointment.status).toBe(AppointmentStatus.CANCELLED);
      expect(result.isLateCancellation).toBe(false);
    });

    it('deve chamar cancel com appointmentId, cancelledBy e reason', async () => {
      await service.execute(makeParams());

      expect(appointmentsRepository.cancel).toHaveBeenCalledWith(
        expect.objectContaining({
          appointmentId: 'uuid-appt-001',
          cancelledBy: 'uuid-user-001',
          reason: 'Paciente solicitou cancelamento',
        }),
      );
    });

    it('deve publicar o evento appointment.cancelled', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'appointment.cancelled',
        expect.objectContaining({ appointmentId: expect.any(String) }),
      );
    });

    it('não deve criar log de auditoria para cancelamento antecipado', async () => {
      await service.execute(makeParams());

      expect(auditLogsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Cancelamento tardio ────────────────────────────────────────────────────
  describe(`quando o cancelamento ocorre com menos de ${appointmentConfig.FREE_CANCEL_HOURS}h de antecedência`, () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({
          scheduledAt: dayjs().add(appointmentConfig.FREE_CANCEL_HOURS - 1, 'hour').toDate(),
        }),
      );
      vi.spyOn(appointmentsRepository, 'cancel').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([]);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve retornar isLateCancellation true', async () => {
      const result = await service.execute(makeParams());

      expect(result.isLateCancellation).toBe(true);
    });

    it('deve criar log de auditoria LATE_CANCELLATION', async () => {
      await service.execute(makeParams());

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'LATE_CANCELLATION',
          resource: 'appointment',
          resourceId: 'uuid-appt-001',
        }),
      );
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
  });

  // ── Já cancelado ───────────────────────────────────────────────────────────
  describe('quando o agendamento já foi cancelado', () => {
    it('deve lançar BusinessRuleError ALREADY_CANCELLED', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'ALREADY_CANCELLED' });
    });
  });

  // ── Já concluído ───────────────────────────────────────────────────────────
  describe('quando o agendamento já foi concluído', () => {
    it('deve lançar BusinessRuleError APPOINTMENT_COMPLETED', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.COMPLETED }),
      );

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'APPOINTMENT_COMPLETED' });
    });
  });

  // ── Lista de espera ────────────────────────────────────────────────────────
  describe('notificação da lista de espera', () => {
    it('deve publicar slot_available para cada entrada da lista de espera quando addToWaitList não é false', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'cancel').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([
        makeWaitListEntry({ id: 'wl-001' }),
        makeWaitListEntry({ id: 'wl-002' }),
      ]);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await service.execute(makeParams({ addToWaitList: true }));

      const slotCalls = (queueProvider.publish as ReturnType<typeof vi.fn>).mock.calls.filter(
        ([key]) => key === 'appointment.slot_available',
      );
      expect(slotCalls).toHaveLength(2);
    });

    it('não deve publicar slot_available quando addToWaitList é false', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'cancel').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([makeWaitListEntry()]);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await service.execute(makeParams({ addToWaitList: false }));

      const slotCalls = (queueProvider.publish as ReturnType<typeof vi.fn>).mock.calls.filter(
        ([key]) => key === 'appointment.slot_available',
      );
      expect(slotCalls).toHaveLength(0);
    });

    it('não deve consultar a lista de espera quando addToWaitList é false', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'cancel').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([]);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await service.execute(makeParams({ addToWaitList: false }));

      expect(waitListEntriesRepository.listByDoctorId).not.toHaveBeenCalled();
    });
  });
});
