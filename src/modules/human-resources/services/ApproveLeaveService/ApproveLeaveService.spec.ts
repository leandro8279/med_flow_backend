import { Leave, LeaveStatus, LeaveType } from '@/modules/human-resources/entities/Leave';
import {
  LeaveRepository,
  ILeaveRepository,
} from '@/modules/human-resources/repositories/LeaveRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IApproveLeaveService } from './IApproveLeaveService';
import { ApproveLeaveService } from './ApproveLeaveService';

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

const makeParams = (overrides: Partial<IApproveLeaveService.Params> = {}): IApproveLeaveService.Params => ({
  leaveId: 'uuid-leave-001',
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ApproveLeaveService', () => {
  let leaveRepository: ILeaveRepository;
  let service: IApproveLeaveService;

  beforeEach(() => {
    vi.restoreAllMocks();

    leaveRepository = new LeaveRepository();

    service = new ApproveLeaveService(leaveRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando a licença existe', () => {
    beforeEach(() => {
      vi.spyOn(leaveRepository, 'findById').mockResolvedValue(makeLeave());
      vi.spyOn(leaveRepository, 'update').mockResolvedValue(
        makeLeave({ status: LeaveStatus.APPROVED, approvedBy: 'uuid-user-001' }),
      );
    });

    it('deve retornar a licença com status APPROVED', async () => {
      const result = await service.execute(makeParams());

      expect(result.status).toBe(LeaveStatus.APPROVED);
    });

    it('deve atualizar a licença com status APPROVED', async () => {
      await service.execute(makeParams());

      expect(leaveRepository.update).toHaveBeenCalledWith(
        'uuid-leave-001',
        expect.objectContaining({ status: LeaveStatus.APPROVED }),
      );
    });

    it('deve atualizar approvedBy com o userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(leaveRepository.update).toHaveBeenCalledWith(
        'uuid-leave-001',
        expect.objectContaining({ approvedBy: 'uuid-user-001' }),
      );
    });

    it('deve usar o id da licença encontrada para atualizar', async () => {
      vi.spyOn(leaveRepository, 'findById').mockResolvedValue(makeLeave({ id: 'uuid-leave-real' }));

      await service.execute(makeParams());

      expect(leaveRepository.update).toHaveBeenCalledWith('uuid-leave-real', expect.anything());
    });

    it('deve consultar a licença pelo leaveId recebido', async () => {
      await service.execute(makeParams({ leaveId: 'uuid-leave-001' }));

      expect(leaveRepository.findById).toHaveBeenCalledWith('uuid-leave-001');
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(leaveRepository.update).toHaveBeenCalledTimes(1);
    });

    it('deve retornar exatamente o que o repositório retornar', async () => {
      const updated = makeLeave({ status: LeaveStatus.APPROVED, approvedBy: 'uuid-user-001' });
      vi.spyOn(leaveRepository, 'update').mockResolvedValue(updated);

      const result = await service.execute(makeParams());

      expect(result).toBe(updated);
    });
  });

  // ── Licença não encontrada ────────────────────────────────────────────────────
  describe('quando a licença não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(leaveRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve chamar update quando a licença não existe', async () => {
      vi.spyOn(leaveRepository, 'update').mockResolvedValue(makeLeave());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(leaveRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Tipos de licença ──────────────────────────────────────────────────────────
  describe('tipos de licença', () => {
    beforeEach(() => {
      vi.spyOn(leaveRepository, 'update').mockResolvedValue(makeLeave({ status: LeaveStatus.APPROVED }));
    });

    it.each([
      LeaveType.VACATION,
      LeaveType.SICK,
      LeaveType.MATERNITY,
      LeaveType.PATERNITY,
      LeaveType.BEREAVEMENT,
      LeaveType.OTHER,
    ])('deve aprovar licença do tipo %s', async (type) => {
      vi.spyOn(leaveRepository, 'findById').mockResolvedValue(makeLeave({ type }));

      const result = await service.execute(makeParams());

      expect(leaveRepository.update).toHaveBeenCalledWith(
        'uuid-leave-001',
        expect.objectContaining({ status: LeaveStatus.APPROVED }),
      );
      expect(result.status).toBe(LeaveStatus.APPROVED);
    });
  });
});
