import { Leave, LeaveStatus, LeaveType } from '@/modules/human-resources/entities/Leave';
import {
  LeaveRepository,
  ILeaveRepository,
} from '@/modules/human-resources/repositories/LeaveRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateLeaveService } from './ICreateLeaveService';
import { CreateLeaveService } from './CreateLeaveService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeLeave(overrides: Partial<Leave> = {}): Leave {
  return {
    id: 'uuid-leave-001',
    staffId: 'uuid-staff-001',
    staff: null as any,
    type: LeaveType.VACATION,
    startDate: new Date('2026-06-01'),
    endDate: new Date('2026-06-15'),
    reason: null,
    approvedBy: null,
    status: LeaveStatus.PENDING,
    approvedAt: null,
    documentUrl: null,
    daysUsed: 10,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<ICreateLeaveService.Params> = {}): ICreateLeaveService.Params => ({
  staffId: 'uuid-staff-001',
  type: LeaveType.VACATION,
  startDate: '2026-06-01',
  endDate: '2026-06-15',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateLeaveService', () => {
  let leaveRepository: ILeaveRepository;
  let service: ICreateLeaveService;

  beforeEach(() => {
    vi.restoreAllMocks();

    leaveRepository = new LeaveRepository();

    service = new CreateLeaveService(leaveRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(leaveRepository, 'create').mockResolvedValue(makeLeave());
    });

    it('deve retornar a licença criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-leave-001', staffId: 'uuid-staff-001' });
    });

    it('deve delegar a criação ao repositório com os params recebidos', async () => {
      await service.execute(makeParams({ type: LeaveType.SICK, reason: 'Cirurgia' }));

      expect(leaveRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ type: LeaveType.SICK, reason: 'Cirurgia' }),
      );
    });

    it('deve repassar staffId ao repositório', async () => {
      await service.execute(makeParams({ staffId: 'uuid-staff-abc' }));

      expect(leaveRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ staffId: 'uuid-staff-abc' }),
      );
    });

    it('deve repassar startDate e endDate ao repositório', async () => {
      await service.execute(makeParams({ startDate: '2026-07-01', endDate: '2026-07-10' }));

      expect(leaveRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ startDate: '2026-07-01', endDate: '2026-07-10' }),
      );
    });

    it('deve repassar reason quando fornecido', async () => {
      await service.execute(makeParams({ reason: 'Licença médica por fratura' }));

      expect(leaveRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ reason: 'Licença médica por fratura' }),
      );
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(leaveRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve retornar exatamente o que o repositório retornar', async () => {
      const leave = makeLeave({ id: 'uuid-leave-xyz' });
      vi.spyOn(leaveRepository, 'create').mockResolvedValue(leave);

      const result = await service.execute(makeParams());

      expect(result).toBe(leave);
    });
  });

  // ── Todos os tipos de licença ─────────────────────────────────────────────────
  describe('tipos de licença', () => {
    beforeEach(() => {
      vi.spyOn(leaveRepository, 'create').mockResolvedValue(makeLeave());
    });

    it.each([
      LeaveType.VACATION,
      LeaveType.SICK,
      LeaveType.MATERNITY,
      LeaveType.PATERNITY,
      LeaveType.BEREAVEMENT,
      LeaveType.OTHER,
    ])('deve criar licença do tipo %s', async (type) => {
      await service.execute(makeParams({ type }));

      expect(leaveRepository.create).toHaveBeenCalledWith(expect.objectContaining({ type }));
    });
  });
});
