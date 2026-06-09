import { ExamOrder, ExamOrderStatus, ExamPriority } from '@/modules/exams/entities/ExamOrder';
import { ExamCategory, ExamType } from '@/modules/exams/entities/ExamType';
import {
  ExamOrdersRepository,
  IExamOrdersRepository,
} from '@/modules/exams/repositories/ExamOrdersRepository';
import {
  ExamTypesRepository,
  IExamTypesRepository,
} from '@/modules/exams/repositories/ExamTypesRepository';
import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import {
  MedicalRecordsRepository,
  IMedicalRecordsRepository,
} from '@/modules/medical-records/repositories/MedicalRecordsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateExamOrderService } from './ICreateExamOrderService';
import { CreateExamOrderService } from './CreateExamOrderService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeMedicalRecord(overrides: Partial<MedicalRecord> = {}): MedicalRecord {
  return {
    id: 'uuid-record-001',
    patientId: 'uuid-patient-001',
    patient: null as any,
    entries: [],
    prescriptions: [],
    examOrders: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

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

const makeParams = (overrides: Partial<ICreateExamOrderService.Params> = {}): ICreateExamOrderService.Params => ({
  userId: 'uuid-user-001',
  medicalRecordId: 'uuid-record-001',
  examTypeId: 'uuid-examtype-001',
  priority: ExamPriority.ROUTINE,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateExamOrderService', () => {
  let examTypesRepository: IExamTypesRepository;
  let medicalRecordsRepository: IMedicalRecordsRepository;
  let examOrdersRepository: IExamOrdersRepository;
  let service: ICreateExamOrderService;

  beforeEach(() => {
    vi.restoreAllMocks();

    examTypesRepository = new ExamTypesRepository();
    medicalRecordsRepository = new MedicalRecordsRepository();
    examOrdersRepository = new ExamOrdersRepository();

    service = new CreateExamOrderService(examTypesRepository, medicalRecordsRepository, examOrdersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando prontuário e tipo de exame existem', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(examTypesRepository, 'findById').mockResolvedValue(makeExamType());
      vi.spyOn(examOrdersRepository, 'create').mockResolvedValue(makeExamOrder());
    });

    it('deve retornar o pedido de exame criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-order-001', medicalRecordId: 'uuid-record-001' });
    });

    it('deve criar o pedido com requesterId igual ao userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(examOrdersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ requesterId: 'uuid-user-001' }),
      );
    });

    it('não deve repassar userId diretamente ao repositório', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(examOrdersRepository.create).not.toHaveBeenCalledWith(
        expect.objectContaining({ userId: expect.anything() }),
      );
    });

    it('deve criar o pedido com a priority recebida', async () => {
      await service.execute(makeParams({ priority: ExamPriority.URGENT }));

      expect(examOrdersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ priority: ExamPriority.URGENT }),
      );
    });

    it('deve criar o pedido com clinicalInfo quando fornecido', async () => {
      await service.execute(makeParams({ clinicalInfo: 'Suspeita de anemia' }));

      expect(examOrdersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ clinicalInfo: 'Suspeita de anemia' }),
      );
    });

    it('deve consultar o prontuário pelo medicalRecordId recebido', async () => {
      await service.execute(makeParams({ medicalRecordId: 'uuid-record-001' }));

      expect(medicalRecordsRepository.findById).toHaveBeenCalledWith('uuid-record-001');
    });

    it('deve consultar o tipo de exame pelo examTypeId recebido', async () => {
      await service.execute(makeParams({ examTypeId: 'uuid-examtype-001' }));

      expect(examTypesRepository.findById).toHaveBeenCalledWith('uuid-examtype-001');
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(examOrdersRepository.create).toHaveBeenCalledTimes(1);
    });
  });

  // ── Cálculo do deadline ──────────────────────────────────────────────────────
  describe('cálculo do deadline', () => {
    it.each([
      [1, 1 * 24 * 60 * 60 * 1000],
      [2, 2 * 24 * 60 * 60 * 1000],
      [5, 5 * 24 * 60 * 60 * 1000],
      [7, 7 * 24 * 60 * 60 * 1000],
    ])('deve calcular deadline como agora + %i dia(s) (%i ms)', async (maxReportDays, expectedMs) => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(examTypesRepository, 'findById').mockResolvedValue(makeExamType({ maxReportDays }));
      vi.spyOn(examOrdersRepository, 'create').mockResolvedValue(makeExamOrder());

      const before = Date.now();
      await service.execute(makeParams());
      const after = Date.now();

      const call = vi.mocked(examOrdersRepository.create).mock.calls[0][0];
      const deadlineMs = call.deadline.getTime();

      expect(deadlineMs).toBeGreaterThanOrEqual(before + expectedMs);
      expect(deadlineMs).toBeLessThanOrEqual(after + expectedMs);
    });

    it('deve passar deadline como instância de Date ao repositório', async () => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(examTypesRepository, 'findById').mockResolvedValue(makeExamType());
      vi.spyOn(examOrdersRepository, 'create').mockResolvedValue(makeExamOrder());

      await service.execute(makeParams());

      expect(examOrdersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ deadline: expect.any(Date) }),
      );
    });
  });

  // ── Prontuário não encontrado ─────────────────────────────────────────────────
  describe('quando o prontuário não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve consultar o tipo de exame quando o prontuário não existe', async () => {
      vi.spyOn(examTypesRepository, 'findById').mockResolvedValue(makeExamType());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(examTypesRepository.findById).not.toHaveBeenCalled();
    });

    it('não deve criar o pedido quando o prontuário não existe', async () => {
      vi.spyOn(examOrdersRepository, 'create').mockResolvedValue(makeExamOrder());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(examOrdersRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Tipo de exame não encontrado ──────────────────────────────────────────────
  describe('quando o tipo de exame não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(examTypesRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve criar o pedido quando o tipo de exame não existe', async () => {
      vi.spyOn(examOrdersRepository, 'create').mockResolvedValue(makeExamOrder());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(examOrdersRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Ordem das validações ─────────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve verificar o prontuário antes do tipo de exame', async () => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(null);
      vi.spyOn(examTypesRepository, 'findById').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicalRecordsRepository.findById).toHaveBeenCalled();
      expect(examTypesRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Prioridades ──────────────────────────────────────────────────────────────
  describe('prioridades do pedido', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(examTypesRepository, 'findById').mockResolvedValue(makeExamType());
      vi.spyOn(examOrdersRepository, 'create').mockResolvedValue(makeExamOrder());
    });

    it.each([ExamPriority.ROUTINE, ExamPriority.URGENT, ExamPriority.CRITICAL])(
      'deve criar pedido com prioridade %s',
      async (priority) => {
        await service.execute(makeParams({ priority }));

        expect(examOrdersRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ priority }),
        );
      },
    );
  });
});
