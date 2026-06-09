import { ExamCategory, ExamType } from '@/modules/exams/entities/ExamType';
import {
  ExamTypesRepository,
  IExamTypesRepository,
} from '@/modules/exams/repositories/ExamTypesRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListExamTypeService } from './IListExamTypeService';
import { ListExamTypeService } from './ListExamTypeService';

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

const makeParams = (overrides: Partial<IListExamTypeService.Params> = {}): IListExamTypeService.Params => ({
  category: ExamCategory.LABORATORY,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListExamTypeService', () => {
  let examTypesRepository: IExamTypesRepository;
  let service: IListExamTypeService;

  beforeEach(() => {
    vi.restoreAllMocks();

    examTypesRepository = new ExamTypesRepository();

    service = new ListExamTypeService(examTypesRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem tipos de exame para a categoria', () => {
    beforeEach(() => {
      vi.spyOn(examTypesRepository, 'listByCategory').mockResolvedValue([
        makeExamType(),
        makeExamType({ id: 'uuid-examtype-002', name: 'Glicemia de Jejum', code: 'GLI-001' }),
      ]);
    });

    it('deve retornar a lista de tipos de exame', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve chamar listByCategory com a categoria recebida', async () => {
      await service.execute(makeParams({ category: ExamCategory.LABORATORY }));

      expect(examTypesRepository.listByCategory).toHaveBeenCalledWith(ExamCategory.LABORATORY);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repositoryResult = [makeExamType(), makeExamType({ id: 'uuid-examtype-002' })];
      vi.spyOn(examTypesRepository, 'listByCategory').mockResolvedValue(repositoryResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repositoryResult);
    });

    it('deve chamar listByCategory exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(examTypesRepository.listByCategory).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ──────────────────────────────────────────────────────────────
  describe('quando não existem tipos de exame para a categoria', () => {
    beforeEach(() => {
      vi.spyOn(examTypesRepository, 'listByCategory').mockResolvedValue([]);
    });

    it('deve retornar lista vazia', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Categorias ────────────────────────────────────────────────────────────────
  describe('categorias de exame', () => {
    beforeEach(() => {
      vi.spyOn(examTypesRepository, 'listByCategory').mockResolvedValue([]);
    });

    it.each([
      ExamCategory.LABORATORY,
      ExamCategory.IMAGING,
      ExamCategory.CARDIOLOGY,
      ExamCategory.PATHOLOGY,
      ExamCategory.OTHER,
    ])('deve repassar a categoria %s ao repositório', async (category) => {
      await service.execute(makeParams({ category }));

      expect(examTypesRepository.listByCategory).toHaveBeenCalledWith(category);
    });
  });
});
