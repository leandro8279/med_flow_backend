import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';
import {
  DispensationsRepository,
  IDispensationsRepository,
} from '@/modules/pharmacies/repositories/DispensationsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListDispensationService } from './IListDispensationService';
import { ListDispensationService } from './ListDispensationService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeDispensation(overrides: Partial<Dispensation> = {}): Dispensation {
  return {
    id: 'uuid-disp-001',
    prescriptionId: 'uuid-presc-001',
    prescription: null as any,
    medicationId: 'uuid-med-001',
    medication: null as any,
    patientId: 'uuid-patient-001',
    dispensedById: 'uuid-user-001',
    dispensedBy: null as any,
    secondCheckBy: null,
    secondChecker: null,
    quantity: 10,
    returnReason: null,
    isReturned: false,
    returnedAt: null,
    createdAt: new Date('2026-01-15T10:00:00.000Z'),
    items: [],
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IListDispensationService.Params> = {},
): IListDispensationService.Params => ({
  page: 1,
  limit: 10,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListDispensationService', () => {
  let dispensationsRepository: IDispensationsRepository;
  let service: IListDispensationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    dispensationsRepository = new DispensationsRepository();
    service = new ListDispensationService(dispensationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem dispensações', () => {
    beforeEach(() => {
      vi.spyOn(dispensationsRepository, 'list').mockResolvedValue({
        dispensations: [
          makeDispensation(),
          makeDispensation({ id: 'uuid-disp-002', patientId: 'uuid-patient-002' }),
        ],
        total: 2,
      });
    });

    it('deve retornar a lista e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.dispensations).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repoResult = { dispensations: [makeDispensation()], total: 1 };
      vi.spyOn(dispensationsRepository, 'list').mockResolvedValue(repoResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repoResult);
    });

    it('deve repassar os params ao repositório sem transformação', async () => {
      const params = makeParams({ page: 3, limit: 20 });

      await service.execute(params);

      expect(dispensationsRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(dispensationsRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem dispensações', () => {
    it('deve retornar lista vazia e total zero', async () => {
      vi.spyOn(dispensationsRepository, 'list').mockResolvedValue({ dispensations: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result.dispensations).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ── Paginação ─────────────────────────────────────────────────────────────────
  describe('paginação', () => {
    beforeEach(() => {
      vi.spyOn(dispensationsRepository, 'list').mockResolvedValue({ dispensations: [], total: 0 });
    });

    it.each([
      [1, 10],
      [2, 25],
      [5, 5],
    ])('deve repassar page %i e limit %i ao repositório', async (page, limit) => {
      await service.execute(makeParams({ page, limit }));

      expect(dispensationsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ page, limit }));
    });
  });
});
