import { appointmentConfig } from '@/config/appointment';

import { Appointment, AppointmentStatus, AppointmentType } from '@/modules/appointments/entities/Appointment';
import {
  AppointmentsRepository,
  IAppointmentsRepository,
} from '@/modules/appointments/repositories/AppointmentsRepository';
import { Leave, LeaveStatus, LeaveType } from '@/modules/human-resources/entities/Leave';
import { Staff, ContractType } from '@/modules/human-resources/entities/Staff';
import {
  ILeaveRepository,
  LeaveRepository,
} from '@/modules/human-resources/repositories/LeaveRepository';
import {
  IStaffRepository,
  StaffRepository,
} from '@/modules/human-resources/repositories/StaffRepository';
import { Patient, Gender } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import { User } from '@/modules/users/entities/User';
import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

import { BusinessRuleError, ConflictError, NotFoundError } from '@/shared/errors/AppError';
import { BullMQProvider, IQueueProvider } from '@/shared/infra/events';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { ICreateAppointmentService } from './ICreateAppointmentService';
import { CreateAppointmentService } from './CreateAppointmentService';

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
    email: 'ana@email.com',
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

function makeStaff(overrides: Partial<Staff> = {}): Staff {
  return {
    id: 'uuid-staff-001',
    userId: 'uuid-doctor-001',
    user: makeUser(),
    department: 'Cardiologia',
    position: 'Médico',
    contractType: ContractType.CLT,
    weeklyHours: 40,
    hiredAt: new Date('2020-01-01'),
    terminatedAt: null,
    createdAt: new Date('2020-01-01'),
    schedules: [],
    leaves: [],
    ...overrides,
  };
}

function makeLeave(overrides: Partial<Leave> = {}): Leave {
  return {
    id: 'uuid-leave-001',
    staffId: 'uuid-staff-001',
    staff: makeStaff(),
    type: LeaveType.VACATION,
    startDate: dayjs().subtract(1, 'day').toDate(),
    endDate: dayjs().add(5, 'day').toDate(),
    reason: 'Férias anuais',
    approvedBy: null,
    status: LeaveStatus.APPROVED,
    approvedAt: null,
    documentUrl: null,
    daysUsed: 0,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

const futureDate = () => dayjs().add(3, 'hour').toISOString();

const makeParams = (overrides: Partial<ICreateAppointmentService.Params> = {}): ICreateAppointmentService.Params => ({
  patientId: 'uuid-patient-001',
  doctorId: 'uuid-doctor-001',
  scheduledAt: futureDate(),
  type: AppointmentType.REGULAR,
  idempotencyKey: 'idem-key-001',
  durationMinutes: 30,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateAppointmentService', () => {
  let appointmentsRepository: IAppointmentsRepository;
  let patientsRepository: IPatientsRepository;
  let usersRepository: IUsersRepository;
  let staffRepository: IStaffRepository;
  let leaveRepository: ILeaveRepository;
  let queueProvider: IQueueProvider;
  let service: ICreateAppointmentService;

  beforeEach(() => {
    vi.restoreAllMocks();

    appointmentsRepository = new AppointmentsRepository();
    patientsRepository = new PatientsRepository();
    usersRepository = new UsersRepository();
    staffRepository = new StaffRepository();
    leaveRepository = new LeaveRepository();
    queueProvider = new BullMQProvider();

    service = new CreateAppointmentService(
      appointmentsRepository,
      patientsRepository,
      usersRepository,
      staffRepository,
      leaveRepository,
      queueProvider,
    );
  });

  // ── Caso feliz ─────────────────────────────────────────────────────────────
  describe('quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findPatientSameDayDoctor').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'create').mockResolvedValue(makeAppointment());
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve criar o agendamento e retorná-lo', async () => {
      const result = await service.execute(makeParams());

      expect(result.id).toBe('uuid-appt-001');
      expect(appointmentsRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve publicar o evento appointment.created na fila', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'appointment.created',
        expect.objectContaining({ patientId: 'uuid-patient-001', doctorId: 'uuid-doctor-001' }),
      );
    });

    it('deve usar duração padrão de 30 minutos quando não informada', async () => {
      await service.execute(makeParams({ durationMinutes: undefined }));

      expect(appointmentsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ durationMinutes: 30 }),
      );
    });

    it('deve usar tipo REGULAR quando não informado', async () => {
      await service.execute(makeParams({ type: undefined }));

      expect(appointmentsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ type: AppointmentType.REGULAR }),
      );
    });

    it('deve converter scheduledAt para Date ao salvar', async () => {
      const scheduled = futureDate();
      await service.execute(makeParams({ scheduledAt: scheduled }));

      expect(appointmentsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ scheduledAt: expect.any(Date) }),
      );
    });

    it('deve passar o idempotencyKey ao criar o agendamento', async () => {
      await service.execute(makeParams({ idempotencyKey: 'chave-unica-123' }));

      expect(appointmentsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ idempotencyKey: 'chave-unica-123' }),
      );
    });
  });

  // ── Idempotência ───────────────────────────────────────────────────────────
  describe('quando idempotencyKey já existe', () => {
    it('deve retornar o agendamento existente sem criar um novo', async () => {
      const existing = makeAppointment({ idempotencyKey: 'idem-key-001' });
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(existing);
      vi.spyOn(appointmentsRepository, 'create').mockResolvedValue(makeAppointment());

      const result = await service.execute(makeParams({ idempotencyKey: 'idem-key-001' }));

      expect(result.id).toBe(existing.id);
      expect(appointmentsRepository.create).not.toHaveBeenCalled();
    });

    it('não deve verificar paciente ou médico ao reaproveitar idempotência', async () => {
      const existing = makeAppointment();
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(existing);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());

      await service.execute(makeParams());

      expect(patientsRepository.findById).not.toHaveBeenCalled();
      expect(usersRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Paciente não encontrado ────────────────────────────────────────────────
  describe('quando o paciente não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve buscar o médico quando o paciente não existe', async () => {
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(usersRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Médico não encontrado ──────────────────────────────────────────────────
  describe('quando o médico não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ── Role inválida ──────────────────────────────────────────────────────────
  describe('quando o usuário não é médico', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
    });

    it.each(['NURSE', 'RECEPTIONIST', 'ADMIN', 'PATIENT'] as const)(
      'deve lançar BusinessRuleError INVALID_DOCTOR para role "%s"',
      async (role) => {
        vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser({ role }));

        await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'INVALID_DOCTOR' });
      },
    );
  });

  // ── CRM expirado ───────────────────────────────────────────────────────────
  describe('quando o CRM do médico está expirado', () => {
    it('deve lançar BusinessRuleError DOCTOR_CRM_EXPIRED', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(
        makeUser({ crm: '123456', crmExpiresAt: dayjs().subtract(1, 'day').toDate() }),
      );

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'DOCTOR_CRM_EXPIRED' });
    });

    it('não deve bloquear médico com CRM ainda válido', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(
        makeUser({ crm: '123456', crmExpiresAt: dayjs().add(1, 'year').toDate() }),
      );
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findPatientSameDayDoctor').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'create').mockResolvedValue(makeAppointment());
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Paciente falecido ──────────────────────────────────────────────────────
  describe('quando o paciente está falecido', () => {
    it('deve lançar BusinessRuleError PATIENT_DECEASED', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ isDeceased: true }));
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'PATIENT_DECEASED' });
    });
  });

  // ── Antecedência insuficiente ──────────────────────────────────────────────
  describe(`quando o agendamento tem menos de ${appointmentConfig.MIN_ADVANCE_HOURS}h de antecedência`, () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
    });

    it('deve lançar BusinessRuleError INSUFFICIENT_ADVANCE_NOTICE', async () => {
      const tooSoon = dayjs().add(appointmentConfig.MIN_ADVANCE_HOURS - 1, 'hour').toISOString();

      await expect(service.execute(makeParams({ scheduledAt: tooSoon }))).rejects.toMatchObject({
        code: 'INSUFFICIENT_ADVANCE_NOTICE',
      });
    });

    it('não deve bloquear agendamento com antecedência suficiente', async () => {
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findPatientSameDayDoctor').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'create').mockResolvedValue(makeAppointment());
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      const okDate = dayjs().add(appointmentConfig.MIN_ADVANCE_HOURS + 1, 'hour').toISOString();

      await expect(service.execute(makeParams({ scheduledAt: okDate }))).resolves.not.toThrow();
    });
  });

  // ── Duração mínima ─────────────────────────────────────────────────────────
  describe(`quando a duração é menor que ${appointmentConfig.MIN_DURATION_MINUTES} minutos`, () => {
    it('deve lançar BusinessRuleError MIN_DURATION_VIOLATION', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());

      await expect(
        service.execute(makeParams({ durationMinutes: appointmentConfig.MIN_DURATION_MINUTES - 1 })),
      ).rejects.toMatchObject({ code: 'MIN_DURATION_VIOLATION' });
    });
  });

  // ── Médico de licença ──────────────────────────────────────────────────────
  describe('quando o médico está de licença na data solicitada', () => {
    it('deve lançar BusinessRuleError DOCTOR_ON_LEAVE', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(makeStaff());
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(makeLeave());
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'DOCTOR_ON_LEAVE' });
    });

    it('deve prosseguir quando médico não tem registro de staff', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findPatientSameDayDoctor').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'create').mockResolvedValue(makeAppointment());
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Conflito de horário do médico ──────────────────────────────────────────
  describe('quando o médico já tem consulta neste horário', () => {
    it('deve lançar ConflictError DOCTOR_SCHEDULE_CONFLICT', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(makeAppointment());

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'DOCTOR_SCHEDULE_CONFLICT' });
    });
  });

  // ── Conflito paciente mesmo dia ────────────────────────────────────────────
  describe('quando o paciente já tem consulta com este médico no mesmo dia', () => {
    it('deve lançar ConflictError PATIENT_SAME_DAY_CONFLICT', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findPatientSameDayDoctor').mockResolvedValue(makeAppointment());

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'PATIENT_SAME_DAY_CONFLICT' });
    });
  });

  // ── Ordem das validações ───────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve verificar idempotência antes do paciente', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(makeAppointment());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);

      await service.execute(makeParams());

      expect(patientsRepository.findById).not.toHaveBeenCalled();
    });

    it('deve verificar paciente antes do médico', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(usersRepository.findById).not.toHaveBeenCalled();
    });

    it('deve verificar role do médico antes do CRM', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(
        makeUser({ role: 'NURSE', crm: '123456', crmExpiresAt: dayjs().subtract(1, 'day').toDate() }),
      );

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'INVALID_DOCTOR' });
    });

    it('deve verificar paciente falecido antes da data de agendamento', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient({ isDeceased: true }));
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());

      await expect(
        service.execute(makeParams({ scheduledAt: dayjs().subtract(1, 'hour').toISOString() })),
      ).rejects.toMatchObject({ code: 'PATIENT_DECEASED' });
    });

    it('deve verificar conflito de horário antes de verificar mesmo dia do paciente', async () => {
      vi.spyOn(appointmentsRepository, 'findByIdempotencyKey').mockResolvedValue(null);
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(usersRepository, 'findById').mockResolvedValue(makeUser());
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'findPatientSameDayDoctor').mockResolvedValue(makeAppointment());

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'DOCTOR_SCHEDULE_CONFLICT' });

      expect(appointmentsRepository.findPatientSameDayDoctor).not.toHaveBeenCalled();
    });
  });
});
