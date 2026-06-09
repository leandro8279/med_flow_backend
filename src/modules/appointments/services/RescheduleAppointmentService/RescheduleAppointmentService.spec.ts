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
import { User } from '@/modules/users/entities/User';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { BullMQProvider, IQueueProvider } from '@/shared/infra/events';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

import { IRescheduleAppointmentService } from './IRescheduleAppointmentService';
import { RescheduleAppointmentService } from './RescheduleAppointmentService';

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

const makeParams = (
  overrides: Partial<IRescheduleAppointmentService.Params> = {},
): IRescheduleAppointmentService.Params => ({
  appointmentId: 'uuid-appt-001',
  scheduledAt: futureDate(),
  rescheduledBy: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('RescheduleAppointmentService', () => {
  let appointmentsRepository: IAppointmentsRepository;
  let staffRepository: IStaffRepository;
  let leaveRepository: ILeaveRepository;
  let queueProvider: IQueueProvider;
  let service: IRescheduleAppointmentService;

  beforeEach(() => {
    vi.restoreAllMocks();

    appointmentsRepository = new AppointmentsRepository();
    staffRepository = new StaffRepository();
    leaveRepository = new LeaveRepository();
    queueProvider = new BullMQProvider();

    service = new RescheduleAppointmentService(
      appointmentsRepository,
      staffRepository,
      leaveRepository,
      queueProvider,
    );
  });

  // ── Caso feliz ─────────────────────────────────────────────────────────────
  describe('quando o reagendamento é válido', () => {
    beforeEach(() => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(0);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'cancel').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(appointmentsRepository, 'create').mockResolvedValue(
        makeAppointment({ id: 'uuid-appt-002' }),
      );
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve retornar o agendamento original e o reagendado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveProperty('original');
      expect(result).toHaveProperty('rescheduled');
      expect(result.rescheduled.id).toBe('uuid-appt-002');
    });

    it('deve cancelar o agendamento original', async () => {
      await service.execute(makeParams());

      expect(appointmentsRepository.cancel).toHaveBeenCalledWith(
        expect.objectContaining({ appointmentId: 'uuid-appt-001' }),
      );
    });

    it('deve criar o novo agendamento com a nova data', async () => {
      const newDate = futureDate();
      await service.execute(makeParams({ scheduledAt: newDate }));

      expect(appointmentsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ scheduledAt: expect.any(Date) }),
      );
    });

    it('deve incrementar o rescheduledCount no novo agendamento', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ rescheduledCount: 2 }),
      );

      await service.execute(makeParams());

      expect(appointmentsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ rescheduledCount: 3 }),
      );
    });

    it('deve publicar o evento appointment.rescheduled', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'appointment.rescheduled',
        expect.objectContaining({
          doctorId: 'uuid-doctor-001',
          patientId: 'uuid-patient-001',
          originalAppointmentId: 'uuid-appt-001',
        }),
      );
    });

    it('deve usar a durationMinutes do agendamento original quando não informada', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ durationMinutes: 45 }),
      );

      await service.execute(makeParams({ durationMinutes: undefined }));

      expect(appointmentsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ durationMinutes: 45 }),
      );
    });

    it('deve aceitar status CONFIRMED para reagendamento', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CONFIRMED }),
      );

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Agendamento não encontrado ─────────────────────────────────────────────
  describe('quando o agendamento não é encontrado', () => {
    it('deve lançar NotFoundError', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });
  });

  // ── Status inválido para reagendamento ─────────────────────────────────────
  describe('quando o agendamento não pode ser reagendado pelo status', () => {
    it.each([AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED])(
      'deve lançar BusinessRuleError APPOINTMENT_NOT_RESCHEDULABLE para status "%s"',
      async (status) => {
        vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment({ status }));

        await expect(service.execute(makeParams())).rejects.toMatchObject({
          code: 'APPOINTMENT_NOT_RESCHEDULABLE',
        });
      },
    );
  });

  // ── Limite mensal ──────────────────────────────────────────────────────────
  describe(`quando o paciente atingiu o limite de ${appointmentConfig.MAX_RESCHEDULE_PER_MONTH} reagendamentos no mês`, () => {
    it('deve lançar BusinessRuleError RESCHEDULE_LIMIT_EXCEEDED', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(
        appointmentConfig.MAX_RESCHEDULE_PER_MONTH,
      );

      await expect(service.execute(makeParams())).rejects.toMatchObject({
        code: 'RESCHEDULE_LIMIT_EXCEEDED',
      });
    });
  });

  // ── Antecedência insuficiente ──────────────────────────────────────────────
  describe('quando a nova data tem antecedência insuficiente', () => {
    it('deve lançar BusinessRuleError INSUFFICIENT_ADVANCE_NOTICE', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(0);

      const tooSoon = dayjs().add(appointmentConfig.MIN_ADVANCE_HOURS - 1, 'hour').toISOString();

      await expect(service.execute(makeParams({ scheduledAt: tooSoon }))).rejects.toMatchObject({
        code: 'INSUFFICIENT_ADVANCE_NOTICE',
      });
    });
  });

  // ── Conflito de horário ────────────────────────────────────────────────────
  describe('quando o médico já tem consulta na nova data', () => {
    it('deve lançar BusinessRuleError DOCTOR_SCHEDULE_CONFLICT', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(0);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(makeAppointment());

      await expect(service.execute(makeParams())).rejects.toMatchObject({
        code: 'DOCTOR_SCHEDULE_CONFLICT',
      });
    });
  });

  // ── Médico de licença ──────────────────────────────────────────────────────
  describe('quando o médico está de licença na nova data', () => {
    it('deve lançar BusinessRuleError DOCTOR_ON_LEAVE', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(0);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(makeStaff());
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(makeLeave());

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'DOCTOR_ON_LEAVE' });
    });

    it('deve prosseguir quando médico não tem registro de staff', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(0);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(null);
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(null);
      vi.spyOn(appointmentsRepository, 'cancel').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(appointmentsRepository, 'create').mockResolvedValue(makeAppointment({ id: 'uuid-appt-002' }));
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Ordem das validações ───────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve verificar status antes do limite mensal', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(
        makeAppointment({ status: AppointmentStatus.CANCELLED }),
      );
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(0);

      await expect(service.execute(makeParams())).rejects.toMatchObject({
        code: 'APPOINTMENT_NOT_RESCHEDULABLE',
      });

      expect(appointmentsRepository.countPatientReschedulesThisMonth).not.toHaveBeenCalled();
    });

    it('deve verificar conflito antes de checar licença do médico', async () => {
      vi.spyOn(appointmentsRepository, 'findById').mockResolvedValue(makeAppointment());
      vi.spyOn(appointmentsRepository, 'countPatientReschedulesThisMonth').mockResolvedValue(0);
      vi.spyOn(appointmentsRepository, 'findDoctorAppointmentsAt').mockResolvedValue(makeAppointment());
      vi.spyOn(staffRepository, 'findByUserId').mockResolvedValue(makeStaff());
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(makeLeave());

      await expect(service.execute(makeParams())).rejects.toMatchObject({
        code: 'DOCTOR_SCHEDULE_CONFLICT',
      });

      expect(staffRepository.findByUserId).not.toHaveBeenCalled();
    });
  });
});
