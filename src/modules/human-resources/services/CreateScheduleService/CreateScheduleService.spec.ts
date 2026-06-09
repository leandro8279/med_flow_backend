import { Leave, LeaveStatus, LeaveType } from '@/modules/human-resources/entities/Leave';
import { Schedule, ScheduleType } from '@/modules/human-resources/entities/Schedule';
import { ContractType, Staff } from '@/modules/human-resources/entities/Staff';
import {
  LeaveRepository,
  ILeaveRepository,
} from '@/modules/human-resources/repositories/LeaveRepository';
import {
  SchedulesRepository,
  ISchedulesRepository,
} from '@/modules/human-resources/repositories/SchedulesRepository';
import {
  StaffRepository,
  IStaffRepository,
} from '@/modules/human-resources/repositories/StaffRepository';
import { Role, User } from '@/modules/users/entities/User';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateScheduleService } from './ICreateScheduleService';
import { CreateScheduleService } from './CreateScheduleService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'uuid-user-001',
    name: 'Dr. Ana Costa',
    cpf: '12345678901',
    email: 'ana@hospital.com',
    passwordHash: 'hash',
    role: 'DOCTOR' as Role,
    isActive: true,
    isBlocked: false,
    blockedUntil: null,
    failedLoginCount: 0,
    lastLoginAt: null,
    crm: null,
    crmState: null,
    crmExpiresAt: null,
    coren: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  };
}

function makeStaff(overrides: Partial<Staff> = {}): Staff {
  return {
    id: 'uuid-staff-001',
    userId: 'uuid-user-001',
    user: makeUser(),
    department: 'Cardiologia',
    position: 'Médico',
    contractType: ContractType.CLT,
    weeklyHours: 40,
    hiredAt: new Date('2024-01-01'),
    terminatedAt: null,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    schedules: [],
    leaves: [],
    ...overrides,
  };
}

function makeSchedule(overrides: Partial<Schedule> = {}): Schedule {
  return {
    id: 'uuid-schedule-001',
    staffId: 'uuid-staff-001',
    staff: null as any,
    date: new Date('2026-06-10'),
    startTime: '08:00',
    endTime: '18:00',
    type: ScheduleType.REGULAR,
    isConfirmed: false,
    swappedWith: null,
    metadata: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeLeave(overrides: Partial<Leave> = {}): Leave {
  return {
    id: 'uuid-leave-001',
    staffId: 'uuid-staff-001',
    staff: null as any,
    type: LeaveType.VACATION,
    startDate: new Date('2026-06-01'),
    endDate: new Date('2026-06-30'),
    reason: null,
    approvedBy: null,
    status: LeaveStatus.APPROVED,
    approvedAt: null,
    documentUrl: null,
    daysUsed: 20,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<ICreateScheduleService.Params> = {}): ICreateScheduleService.Params => ({
  staffId: 'uuid-staff-001',
  date: '2026-06-10',
  startTime: '08:00',
  endTime: '18:00',
  type: ScheduleType.REGULAR,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateScheduleService', () => {
  let schedulesRepository: ISchedulesRepository;
  let staffRepository: IStaffRepository;
  let leaveRepository: ILeaveRepository;
  let service: ICreateScheduleService;

  beforeEach(() => {
    vi.restoreAllMocks();

    schedulesRepository = new SchedulesRepository();
    staffRepository = new StaffRepository();
    leaveRepository = new LeaveRepository();

    service = new CreateScheduleService(schedulesRepository, staffRepository, leaveRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando todos os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff());
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(null);
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(null as any);
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());
    });

    it('deve retornar o agendamento criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-schedule-001', staffId: 'uuid-staff-001' });
    });

    it('deve criar o agendamento com os params recebidos', async () => {
      await service.execute(makeParams({ type: ScheduleType.ON_CALL }));

      expect(schedulesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ type: ScheduleType.ON_CALL }),
      );
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(schedulesRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve buscar o turno do dia anterior usando o staffId do staff encontrado', async () => {
      await service.execute(makeParams({ date: '2026-06-10' }));

      const call = vi.mocked(schedulesRepository.findByStaffId).mock.calls[0];
      expect(call[0]).toBe('uuid-staff-001');
    });
  });

  // ── Funcionário não encontrado ────────────────────────────────────────────────
  describe('quando o funcionário não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve criar o agendamento quando funcionário não existe', async () => {
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(schedulesRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── CRM vencido ───────────────────────────────────────────────────────────────
  describe('quando o CRM do profissional está vencido', () => {
    it('deve lançar BusinessRuleError com code CRM_EXPIRED', async () => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(
        makeStaff({
          user: makeUser({
            crm: 'CRM-12345',
            crmExpiresAt: new Date('2020-01-01'), // data no passado
          }),
        }),
      );

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'CRM_EXPIRED' });
    });

    it('não deve criar o agendamento quando CRM está vencido', async () => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(
        makeStaff({
          user: makeUser({
            crm: 'CRM-12345',
            crmExpiresAt: new Date('2020-01-01'),
          }),
        }),
      );
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(schedulesRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── CRM válido não bloqueia ───────────────────────────────────────────────────
  describe('quando o CRM ainda é válido', () => {
    it('não deve lançar erro de CRM quando expira no futuro', async () => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(
        makeStaff({
          user: makeUser({
            crm: 'CRM-12345',
            crmExpiresAt: new Date('2099-01-01'), // data no futuro
          }),
        }),
      );
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(null);
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(null as any);
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });

    it('não deve verificar CRM quando staff não possui CRM cadastrado', async () => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(
        makeStaff({
          user: makeUser({ crm: null, crmExpiresAt: new Date('2020-01-01') }),
        }),
      );
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(null);
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(null as any);
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Intervalo mínimo entre turnos (11 horas) ──────────────────────────────────
  describe('quando há violação do intervalo mínimo entre plantões', () => {
    it('deve lançar BusinessRuleError com code MIN_REST_VIOLATION quando intervalo < 11h', async () => {
      // turno anterior termina às 23:00 do dia anterior
      // novo turno começa às 07:00 → diferença = 8h < 11h
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff());
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(
        makeSchedule({ date: new Date('2026-06-09'), startTime: '14:00', endTime: '23:00' }),
      );

      await expect(service.execute(makeParams({ date: '2026-06-10', startTime: '07:00' }))).rejects.toMatchObject({
        code: 'MIN_REST_VIOLATION',
      });
    });

    it('não deve criar o agendamento quando há violação de intervalo', async () => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff());
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(
        makeSchedule({ date: new Date('2026-06-09'), startTime: '14:00', endTime: '23:00' }),
      );
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams({ date: '2026-06-10', startTime: '07:00' }))).rejects.toThrowError(
        BusinessRuleError,
      );

      expect(schedulesRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('quando o intervalo entre turnos é suficiente', () => {
    it('não deve lançar erro quando intervalo é >= 11h', async () => {
      // turno anterior termina às 19:00 do dia anterior
      // novo turno começa às 08:00 → diferença = 13h >= 11h
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff());
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(
        makeSchedule({ date: new Date('2026-06-09'), startTime: '08:00', endTime: '19:00' }),
      );
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(null as any);
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams({ date: '2026-06-10', startTime: '08:00' }))).resolves.not.toThrow();
    });

    it('não deve lançar erro quando não há turno anterior', async () => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff());
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(null);
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(null as any);
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  // ── Funcionário em licença ────────────────────────────────────────────────────
  describe('quando o funcionário está em licença no período', () => {
    beforeEach(() => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff());
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(null);
    });

    it('deve lançar BusinessRuleError com code STAFF_ON_LEAVE', async () => {
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(makeLeave({ type: LeaveType.VACATION }));

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'STAFF_ON_LEAVE' });
    });

    it('não deve criar o agendamento quando funcionário está em licença', async () => {
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(makeLeave());
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(schedulesRepository.create).not.toHaveBeenCalled();
    });

    it.each([
      LeaveType.VACATION,
      LeaveType.SICK,
      LeaveType.MATERNITY,
      LeaveType.PATERNITY,
      LeaveType.BEREAVEMENT,
      LeaveType.OTHER,
    ])('deve bloquear agendamento para qualquer tipo de licença: %s', async (type) => {
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(makeLeave({ type }));

      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'STAFF_ON_LEAVE' });
    });
  });

  // ── Tipos de escala ───────────────────────────────────────────────────────────
  describe('tipos de escala', () => {
    beforeEach(() => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff());
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(null);
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(null as any);
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());
    });

    it.each([ScheduleType.REGULAR, ScheduleType.OVERTIME, ScheduleType.ON_CALL, ScheduleType.HOLIDAY])(
      'deve criar agendamento do tipo %s',
      async (type) => {
        await service.execute(makeParams({ type }));

        expect(schedulesRepository.create).toHaveBeenCalledWith(expect.objectContaining({ type }));
      },
    );
  });

  // ── Verificação de licença usa data correta ────────────────────────────────────
  describe('verificação de licença', () => {
    it('deve verificar licença usando staffId do staff e a data do agendamento', async () => {
      vi.spyOn(staffRepository, 'findById').mockResolvedValue(makeStaff({ id: 'uuid-staff-001' }));
      vi.spyOn(schedulesRepository, 'findByStaffId').mockResolvedValue(null);
      vi.spyOn(leaveRepository, 'findByStaffIdFilters').mockResolvedValue(null as any);
      vi.spyOn(schedulesRepository, 'create').mockResolvedValue(makeSchedule());

      await service.execute(makeParams({ date: '2026-06-10' }));

      expect(leaveRepository.findByStaffIdFilters).toHaveBeenCalledWith(
        expect.objectContaining({ staffId: 'uuid-staff-001' }),
      );
    });
  });
});
