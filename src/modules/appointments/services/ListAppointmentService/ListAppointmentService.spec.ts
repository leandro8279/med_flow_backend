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

import { ForbiddenError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { IListAppointmentService } from './IListAppointmentService';
import { ListAppointmentService } from './ListAppointmentService';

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
    reason: null,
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

const makeParams = (overrides: Partial<IListAppointmentService.Params> = {}): IListAppointmentService.Params => ({
  role: 'DOCTOR',
  userId: 'uuid-user-001',
  page: 1,
  limit: 10,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListAppointmentService', () => {
  let patientsRepository: IPatientsRepository;
  let appointmentsRepository: IAppointmentsRepository;
  let service: IListAppointmentService;

  beforeEach(() => {
    vi.restoreAllMocks();

    patientsRepository = new PatientsRepository();
    appointmentsRepository = new AppointmentsRepository();

    service = new ListAppointmentService(patientsRepository, appointmentsRepository);
  });

  // ── Roles não-paciente ─────────────────────────────────────────────────────
  describe('quando o usuário não é PATIENT', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'list').mockResolvedValue({ appointments: [], total: 0 });
    });

    it.each(['DOCTOR', 'ADMIN', 'NURSE', 'RECEPTIONIST'] as const)(
      'deve chamar list sem buscar perfil de paciente para role "%s"',
      async (role) => {
        vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(makePatient());

        await service.execute(makeParams({ role }));

        expect(patientsRepository.findByUserId).not.toHaveBeenCalled();
        expect(appointmentsRepository.list).toHaveBeenCalledTimes(1);
      },
    );

    it('deve retornar a lista e o total retornados pelo repositório', async () => {
      const appointments = [makeAppointment(), makeAppointment({ id: 'uuid-appt-002' })];
      vi.spyOn(appointmentsRepository, 'list').mockResolvedValue({ appointments, total: 2 });

      const result = await service.execute(makeParams());

      expect(result.appointments).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve repassar filtros de doutorId ao repositório', async () => {
      await service.execute(makeParams({ doctorId: 'uuid-doctor-001' }));

      expect(appointmentsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ doctorId: 'uuid-doctor-001' }),
      );
    });

    it('deve repassar filtro de status ao repositório', async () => {
      await service.execute(makeParams({ status: AppointmentStatus.CONFIRMED }));

      expect(appointmentsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ status: AppointmentStatus.CONFIRMED }),
      );
    });

    it('deve converter strings de data para objetos Date ao repassar ao repositório', async () => {
      const from = '2026-06-01T00:00:00.000Z';
      const to = '2026-06-30T23:59:59.000Z';

      await service.execute(makeParams({ from, to }));

      expect(appointmentsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({
          from: expect.any(Date),
          to: expect.any(Date),
        }),
      );
    });

    it('deve repassar undefined para from/to quando não informados', async () => {
      await service.execute(makeParams());

      expect(appointmentsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ from: undefined, to: undefined }),
      );
    });
  });

  // ── Role PATIENT ───────────────────────────────────────────────────────────
  describe('quando o usuário é PATIENT', () => {
    beforeEach(() => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(makePatient());
      vi.spyOn(appointmentsRepository, 'list').mockResolvedValue({
        appointments: [makeAppointment()],
        total: 1,
      });
    });

    it('deve buscar o perfil de paciente pelo userId', async () => {
      await service.execute(makeParams({ role: 'PATIENT', userId: 'uuid-user-patient-001' }));

      expect(patientsRepository.findByUserId).toHaveBeenCalledWith('uuid-user-patient-001');
    });

    it('deve injetar o patientId do perfil encontrado nos params de listagem', async () => {
      await service.execute(makeParams({ role: 'PATIENT', userId: 'uuid-user-patient-001' }));

      expect(appointmentsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ patientId: 'uuid-patient-001' }),
      );
    });

    it('deve lançar ForbiddenError quando o perfil de paciente não existe', async () => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(null);

      await expect(
        service.execute(makeParams({ role: 'PATIENT', userId: 'uuid-user-sem-perfil' })),
      ).rejects.toThrowError(ForbiddenError);
    });

    it('não deve chamar list quando o perfil de paciente não é encontrado', async () => {
      vi.spyOn(patientsRepository, 'findByUserId').mockResolvedValue(null);

      await expect(service.execute(makeParams({ role: 'PATIENT' }))).rejects.toThrowError(ForbiddenError);

      expect(appointmentsRepository.list).not.toHaveBeenCalled();
    });
  });

  // ── Paginação e ordenação ──────────────────────────────────────────────────
  describe('paginação e ordenação', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'list').mockResolvedValue({ appointments: [], total: 0 });
    });

    it('deve repassar page e limit ao repositório', async () => {
      await service.execute(makeParams({ page: 3, limit: 20 }));

      expect(appointmentsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ page: 3, limit: 20 }),
      );
    });

    it('deve aceitar campo sort válido e repassar ao repositório', async () => {
      await service.execute(makeParams({ sort: 'scheduledAt:DESC' }));

      expect(appointmentsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ sort: expect.any(Object) }),
      );
    });
  });
});
