import { Appointment, AppointmentStatus, AppointmentType } from '@/modules/appointments/entities/Appointment';
import {
  AppointmentsRepository,
  IAppointmentsRepository,
} from '@/modules/appointments/repositories/AppointmentsRepository';
import { Patient, Gender } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import { User } from '@/modules/users/entities/User';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { IGetAppointmentByIdService } from './IGetAppointmentByIdService';
import { GetAppointmentByIdService } from './GetAppointmentByIdService';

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
    userId: 'uuid-user-patient-001',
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
  overrides: Partial<IGetAppointmentByIdService.Params> = {},
): IGetAppointmentByIdService.Params => ({
  appointmentId: 'uuid-appt-001',
  userId: 'uuid-user-001',
  role: 'DOCTOR',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetAppointmentByIdService', () => {
  let appointmentsRepository: IAppointmentsRepository;
  let patientsRepository: IPatientsRepository;
  let service: IGetAppointmentByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();

    appointmentsRepository = new AppointmentsRepository();
    patientsRepository = new PatientsRepository();

    service = new GetAppointmentByIdService(appointmentsRepository, patientsRepository);
  });

  // ── Roles não-paciente ─────────────────────────────────────────────────────
  describe('quando o usuário não é PATIENT', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
    });

    it.each(['DOCTOR', 'ADMIN', 'NURSE', 'RECEPTIONIST'] as const)(
      'deve retornar o agendamento para role "%s" sem verificar perfil de paciente',
      async (role) => {
        const result = await service.execute(makeParams({ role }));

        expect(result.id).toBe('uuid-appt-001');
        expect(patientsRepository.findByUserId).toBeUndefined;
      },
    );

    it('não deve consultar patientsRepository para roles não-PATIENT', async () => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(makePatient());

      await service.execute(makeParams({ role: 'DOCTOR' }));

      expect(patientsRepository.findByUserId).not.toHaveBeenCalled();
    });
  });

  // ── Role PATIENT com acesso correto ────────────────────────────────────────
  describe('quando o usuário é PATIENT e o agendamento lhe pertence', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ patientId: 'uuid-patient-001' }),
      );
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(
        makePatient({ id: 'uuid-patient-001' }),
      );
    });

    it('deve retornar o agendamento', async () => {
      const result = await service.execute(makeParams({ role: 'PATIENT', userId: 'uuid-user-patient-001' }));

      expect(result.id).toBe('uuid-appt-001');
    });

    it('deve buscar o perfil de paciente pelo userId', async () => {
      await service.execute(makeParams({ role: 'PATIENT', userId: 'uuid-user-patient-001' }));

      expect(patientsRepository.findByUserId).toHaveBeenCalledWith('uuid-user-patient-001');
    });
  });

  // ── Role PATIENT sem perfil de paciente ────────────────────────────────────
  describe('quando o usuário é PATIENT mas não tem perfil de paciente', () => {
    it('deve lançar ForbiddenError', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(null);

      await expect(
        service.execute(makeParams({ role: 'PATIENT', userId: 'uuid-user-sem-perfil' })),
      ).rejects.toThrowError(ForbiddenError);
    });
  });

  // ── Role PATIENT tentando acessar agendamento de outro paciente ────────────
  describe('quando o PATIENT tenta acessar um agendamento de outro paciente', () => {
    it('deve lançar ForbiddenError', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ patientId: 'uuid-patient-outro' }),
      );
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(
        makePatient({ id: 'uuid-patient-001' }),
      );

      await expect(
        service.execute(makeParams({ role: 'PATIENT', userId: 'uuid-user-patient-001' })),
      ).rejects.toThrowError(ForbiddenError);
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

    it('não deve verificar o perfil de paciente quando o agendamento não existe', async () => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(makePatient());

      await expect(service.execute(makeParams({ role: 'PATIENT' }))).rejects.toThrowError(NotFoundError);

      expect(patientsRepository.findByUserId).not.toHaveBeenCalled();
    });
  });
});
