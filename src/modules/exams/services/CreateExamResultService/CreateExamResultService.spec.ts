import { ExamOrder, ExamOrderStatus, ExamPriority } from '@/modules/exams/entities/ExamOrder';
import { ExamResult } from '@/modules/exams/entities/ExamResult';
import { ExamCategory, ExamType } from '@/modules/exams/entities/ExamType';
import {
  ExamOrdersRepository,
  IExamOrdersRepository,
} from '@/modules/exams/repositories/ExamOrdersRepository';
import {
  ExamResultsRepository,
  IExamResultsRepository,
} from '@/modules/exams/repositories/ExamResultsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateExamResultService } from './ICreateExamResultService';
import { CreateExamResultService } from './CreateExamResultService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeExamType(overrides: Partial<ExamType> = {}): ExamType {
  return {
    id: 'uuid-examtype-001',
    name: 'Hemograma Completo',
    code: 'HEM-001',
    category: ExamCategory.LABORATORY,
    maxReportDays: 2,
    referenceValues: null,
    isActive: true,
    examOrders: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeExamResult(overrides: Partial<ExamResult> = {}): ExamResult {
  return {
    id: 'uuid-result-001',
    examOrderId: 'uuid-order-001',
    examOrder: null as any,
    validatedById: 'uuid-user-001',
    validatedBy: null as any,
    result: { value: '12 g/dL' },
    isCritical: false,
    criticalNotifiedAt: null,
    validatedAt: new Date('2026-01-01T00:00:00.000Z'),
    reportFileKey: null,
    version: 1,
    previousVersionId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeExamOrder(overrides: Partial<ExamOrder> = {}): ExamOrder {
  return {
    id: 'uuid-order-001',
    medicalRecordId: 'uuid-record-001',
    medicalRecord: null as any,
    requesterId: 'uuid-requester-001',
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

function makeQueueProvider(): IQueueProvider {
  return {
    connect: async () => {},
    close: async () => {},
    publish: async () => true,
    consume: async () => {},
    isAvailable: () => true,
  };
}

const makeParams = (overrides: Partial<ICreateExamResultService.Params> = {}): ICreateExamResultService.Params => ({
  userId: 'uuid-user-001',
  isCritical: false,
  examOrderId: 'uuid-order-001',
  result: { value: '12 g/dL' },
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateExamResultService', () => {
  let examResultsRepository: IExamResultsRepository;
  let examOrdersRepository: IExamOrdersRepository;
  let queueProvider: IQueueProvider;
  let service: ICreateExamResultService;

  beforeEach(() => {
    vi.restoreAllMocks();

    examResultsRepository = new ExamResultsRepository();
    examOrdersRepository = new ExamOrdersRepository();
    queueProvider = makeQueueProvider();

    service = new CreateExamResultService(examResultsRepository, examOrdersRepository, queueProvider);
  });

  // ── Pedido não encontrado ────────────────────────────────────────────────────
  describe('quando o pedido não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve criar resultado quando o pedido não existe', async () => {
      vi.spyOn(examResultsRepository, 'create').mockResolvedValue(makeExamResult());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(examResultsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Pedido cancelado ─────────────────────────────────────────────────────────
  describe('quando o pedido está cancelado', () => {
    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'findById').mockResolvedValue(
        makeExamOrder({ status: ExamOrderStatus.CANCELLED }),
      );
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code ORDER_CANCELLED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'ORDER_CANCELLED' });
    });

    it('não deve criar resultado em pedido cancelado', async () => {
      vi.spyOn(examResultsRepository, 'create').mockResolvedValue(makeExamResult());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(examResultsRepository.create).not.toHaveBeenCalled();
    });

    it('não deve atualizar resultado em pedido cancelado', async () => {
      vi.spyOn(examResultsRepository, 'update').mockResolvedValue(makeExamResult());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(examResultsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Primeiro resultado (sem resultado anterior) ──────────────────────────────
  describe('quando o pedido não possui resultado anterior', () => {
    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'findById').mockResolvedValue(makeExamOrder({ result: null }));
      vi.spyOn(examResultsRepository, 'create').mockResolvedValue(makeExamResult());
      vi.spyOn(examOrdersRepository, 'update').mockResolvedValue(makeExamOrder({ status: ExamOrderStatus.COMPLETED }));
    });

    it('deve retornar o resultado criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-result-001', examOrderId: 'uuid-order-001' });
    });

    it('deve chamar create com o resultado e userId corretos', async () => {
      await service.execute(makeParams({ result: { value: '14 g/dL' }, userId: 'uuid-user-001' }));

      expect(examResultsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          result: { value: '14 g/dL' },
          validatedById: 'uuid-user-001',
          examOrderId: 'uuid-order-001',
        }),
      );
    });

    it('deve chamar create com validatedAt como instância de Date', async () => {
      await service.execute(makeParams());

      expect(examResultsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ validatedAt: expect.any(Date) }),
      );
    });

    it('deve chamar create com isCritical correto', async () => {
      await service.execute(makeParams({ isCritical: false }));

      expect(examResultsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ isCritical: false }),
      );
    });

    it('deve atualizar o status do pedido para COMPLETED', async () => {
      await service.execute(makeParams());

      expect(examOrdersRepository.update).toHaveBeenCalledWith(
        'uuid-order-001',
        expect.objectContaining({ status: ExamOrderStatus.COMPLETED }),
      );
    });

    it('não deve chamar update no examResultsRepository (exceto criticalNotifiedAt)', async () => {
      vi.spyOn(examResultsRepository, 'update').mockResolvedValue(makeExamResult());

      await service.execute(makeParams());

      expect(examResultsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Atualização de resultado existente ───────────────────────────────────────
  describe('quando o pedido já possui resultado anterior', () => {
    const previousResult = makeExamResult({ id: 'uuid-result-prev', version: 1 });

    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'findById').mockResolvedValue(makeExamOrder({ result: previousResult }));
      vi.spyOn(examResultsRepository, 'update').mockResolvedValue(makeExamResult({ id: 'uuid-result-prev', version: 2 }));
    });

    it('deve retornar o resultado atualizado', async () => {
      const result = await service.execute(makeParams());

      expect(result.version).toBe(2);
    });

    it('deve chamar update com version incrementada em 1', async () => {
      await service.execute(makeParams());

      expect(examResultsRepository.update).toHaveBeenCalledWith(
        'uuid-result-prev',
        expect.objectContaining({ version: previousResult.version + 1 }),
      );
    });

    it('deve chamar update com previousVersionId igual ao id do resultado anterior', async () => {
      await service.execute(makeParams());

      expect(examResultsRepository.update).toHaveBeenCalledWith(
        'uuid-result-prev',
        expect.objectContaining({ previousVersionId: 'uuid-result-prev' }),
      );
    });

    it('deve chamar update com o novo resultado e userId corretos', async () => {
      await service.execute(makeParams({ result: { value: '9 g/dL' }, userId: 'uuid-user-001' }));

      expect(examResultsRepository.update).toHaveBeenCalledWith(
        'uuid-result-prev',
        expect.objectContaining({
          result: { value: '9 g/dL' },
          validatedById: 'uuid-user-001',
        }),
      );
    });

    it('deve chamar update com validatedAt como instância de Date', async () => {
      await service.execute(makeParams());

      expect(examResultsRepository.update).toHaveBeenCalledWith(
        'uuid-result-prev',
        expect.objectContaining({ validatedAt: expect.any(Date) }),
      );
    });

    it('não deve chamar create quando já existe resultado', async () => {
      vi.spyOn(examResultsRepository, 'create').mockResolvedValue(makeExamResult());

      await service.execute(makeParams());

      expect(examResultsRepository.create).not.toHaveBeenCalled();
    });

    it('não deve atualizar o status do pedido quando já existe resultado', async () => {
      vi.spyOn(examOrdersRepository, 'update').mockResolvedValue(makeExamOrder());

      await service.execute(makeParams());

      expect(examOrdersRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Resultado crítico ────────────────────────────────────────────────────────
  describe('quando o resultado é crítico (isCritical = true)', () => {
    const orderWithExamType = makeExamOrder({
      result: null,
      examType: makeExamType({ name: 'Hemograma Completo' }),
    });

    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'findById')
        .mockResolvedValueOnce(makeExamOrder({ result: null }))
        .mockResolvedValueOnce(orderWithExamType);
      vi.spyOn(examResultsRepository, 'create').mockResolvedValue(makeExamResult({ isCritical: true }));
      vi.spyOn(examResultsRepository, 'update').mockResolvedValue(makeExamResult({ isCritical: true, criticalNotifiedAt: new Date() }));
      vi.spyOn(examOrdersRepository, 'update').mockResolvedValue(makeExamOrder({ status: ExamOrderStatus.COMPLETED }));
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve buscar o pedido completo com examType para notificação', async () => {
      await service.execute(makeParams({ isCritical: true }));

      expect(examOrdersRepository.findById).toHaveBeenCalledWith(
        'uuid-order-001',
        expect.objectContaining({ examType: true }),
      );
    });

    it('deve atualizar criticalNotifiedAt no resultado', async () => {
      await service.execute(makeParams({ isCritical: true }));

      expect(examResultsRepository.update).toHaveBeenCalledWith(
        'uuid-result-001',
        expect.objectContaining({ criticalNotifiedAt: expect.any(Date) }),
      );
    });

    it('deve publicar evento "exam.critical_result" na fila', async () => {
      await service.execute(makeParams({ isCritical: true }));

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'exam.critical_result',
        expect.objectContaining({
          examOrderId: 'uuid-order-001',
          requesterId: 'uuid-requester-001',
          examType: 'Hemograma Completo',
        }),
      );
    });

    it('deve publicar o evento exatamente uma vez', async () => {
      await service.execute(makeParams({ isCritical: true }));

      expect(queueProvider.publish).toHaveBeenCalledTimes(1);
    });
  });

  // ── Resultado não crítico ────────────────────────────────────────────────────
  describe('quando o resultado não é crítico (isCritical = false)', () => {
    beforeEach(() => {
      vi.spyOn(examOrdersRepository, 'findById').mockResolvedValue(makeExamOrder({ result: null }));
      vi.spyOn(examResultsRepository, 'create').mockResolvedValue(makeExamResult());
      vi.spyOn(examOrdersRepository, 'update').mockResolvedValue(makeExamOrder());
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('não deve publicar evento na fila', async () => {
      await service.execute(makeParams({ isCritical: false }));

      expect(queueProvider.publish).not.toHaveBeenCalled();
    });

    it('não deve atualizar criticalNotifiedAt no resultado', async () => {
      vi.spyOn(examResultsRepository, 'update').mockResolvedValue(makeExamResult());

      await service.execute(makeParams({ isCritical: false }));

      expect(examResultsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── busca inicial com relação result ────────────────────────────────────────
  describe('busca do pedido com relação result', () => {
    it('deve buscar o pedido com a relação result carregada', async () => {
      vi.spyOn(examOrdersRepository, 'findById').mockResolvedValue(makeExamOrder({ result: null }));
      vi.spyOn(examResultsRepository, 'create').mockResolvedValue(makeExamResult());
      vi.spyOn(examOrdersRepository, 'update').mockResolvedValue(makeExamOrder());

      await service.execute(makeParams());

      expect(examOrdersRepository.findById).toHaveBeenCalledWith(
        'uuid-order-001',
        expect.objectContaining({ result: true }),
      );
    });
  });
});
