import { ExamOrder, ExamOrderStatus, ExamPriority } from '@/modules/exams/entities/ExamOrder';
import {
  ExamOrdersRepository,
  IExamOrdersRepository,
} from '@/modules/exams/repositories/ExamOrdersRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListExamOrderService } from './IListExamOrderService';
import { ListExamOrderService } from './ListExamOrderService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeExamOrder(overrides: Partial<ExamOrder> = {}): ExamOrder {
  return {
    id: 'uuid-order-001',
    medicalRecordId: 'uuid-record-001',
    medicalRecord: null as any,
    requesterId: 'uuid-user-001',
    requester: null as any,
    examTypeId: 'uuid-examtype-001',
    examType: null as any,
    priority: ExamPriority.ROUTINE,
    status: ExamOrderStatus.PENDING,
    clinicalInfo: null,
    deadline: new Date('2026-01-03T00:00:00.000Z'),
    result: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IListExamOrderService.Params> = {}): IListExamOrderService.Params => ({
  status: ExamOrderStatus.PENDING,
  medicalRecordId: 'uuid-record-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListExamOrderService', () => {
  let examOrdersRepository: IExamOrdersRepository;
  let service: IListExamOrderService;

  beforeEach(() => {
    vi.restoreAllMocks();

    examOrdersRepository = new ExamOrdersRepository();

    service = new ListExamOrderService(examOrdersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem pedidos de exame', () => {
    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'list').mockResolvedValue([
        makeExamOrder(),
        makeExamOrder({ id: 'uuid-order-002' }),
      ]);
    });

    it('deve retornar a lista de pedidos', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve repassar os params diretamente ao repositório', async () => {
      const params = makeParams({ status: ExamOrderStatus.COMPLETED, medicalRecordId: 'uuid-record-002' });

      await service.execute(params);

      expect(examOrdersRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repositoryResult = [makeExamOrder(), makeExamOrder({ id: 'uuid-order-002' })];
      vi.spyOn(examOrdersRepository, 'list').mockResolvedValue(repositoryResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repositoryResult);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(examOrdersRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ──────────────────────────────────────────────────────────────
  describe('quando não existem pedidos', () => {
    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'list').mockResolvedValue([]);
    });

    it('deve retornar lista vazia', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Filtros ──────────────────────────────────────────────────────────────────
  describe('filtros', () => {
    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'list').mockResolvedValue([]);
    });

    it.each([
      ExamOrderStatus.PENDING,
      ExamOrderStatus.IN_PROGRESS,
      ExamOrderStatus.COMPLETED,
      ExamOrderStatus.CANCELLED,
    ])('deve repassar status %s ao repositório', async (status) => {
      await service.execute(makeParams({ status }));

      expect(examOrdersRepository.list).toHaveBeenCalledWith(expect.objectContaining({ status }));
    });

    it('deve repassar medicalRecordId ao repositório', async () => {
      await service.execute(makeParams({ medicalRecordId: 'uuid-record-abc' }));

      expect(examOrdersRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ medicalRecordId: 'uuid-record-abc' }),
      );
    });
  });
});
