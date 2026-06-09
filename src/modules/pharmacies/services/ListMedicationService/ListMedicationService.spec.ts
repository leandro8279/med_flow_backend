import { Medication } from '@/modules/medications/entities/Medication';
import {
  IMedicationsRepository,
  MedicationsRepository,
} from '@/modules/medications/repositories/MedicationsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListMedicationService } from './IListMedicationService';
import { ListMedicationService } from './ListMedicationService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeMedication(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'uuid-med-001',
    name: 'Dipirona',
    genericName: null,
    activeIngredient: null,
    concentration: null,
    pharmaceuticalForm: null,
    manufacturer: null,
    anvisa: null,
    isControlled: false,
    controlledClass: null,
    isActive: true,
    minStock: 50,
    currentStock: 200,
    batches: [],
    prescriptionItems: [],
    interactions1: [],
    interactions2: [],
    dispensations: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IListMedicationService.Params> = {},
): IListMedicationService.Params => ({
  page: 1,
  limit: 10,
  search: '',
  isControlled: false,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListMedicationService (farmácia)', () => {
  let medicationsRepository: IMedicationsRepository;
  let service: IListMedicationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    medicationsRepository = new MedicationsRepository();
    service = new ListMedicationService(medicationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem medicamentos', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'list').mockResolvedValue({
        medications: [makeMedication(), makeMedication({ id: 'uuid-med-002', name: 'Amoxicilina' })],
        total: 2,
      });
    });

    it('deve retornar a lista e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.medications).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve repassar os params ao repositório sem transformação', async () => {
      const params = makeParams({ page: 2, limit: 5, search: 'dipirona', isControlled: true });

      await service.execute(params);

      expect(medicationsRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repoResult = { medications: [makeMedication()], total: 1 };
      vi.spyOn(medicationsRepository, 'list').mockResolvedValue(repoResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repoResult);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(medicationsRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem medicamentos', () => {
    it('deve retornar lista vazia e total zero', async () => {
      vi.spyOn(medicationsRepository, 'list').mockResolvedValue({ medications: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result.medications).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ── Filtros e paginação ───────────────────────────────────────────────────────
  describe('filtros e paginação', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'list').mockResolvedValue({ medications: [], total: 0 });
    });

    it.each([
      [1, 10],
      [2, 25],
      [5, 5],
    ])('deve repassar page %i e limit %i ao repositório', async (page, limit) => {
      await service.execute(makeParams({ page, limit }));

      expect(medicationsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ page, limit }));
    });

    it.each([true, false])('deve repassar isControlled=%s ao repositório', async (isControlled) => {
      await service.execute(makeParams({ isControlled }));

      expect(medicationsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ isControlled }));
    });

    it('deve repassar o termo de busca ao repositório', async () => {
      await service.execute(makeParams({ search: 'amoxicilina' }));

      expect(medicationsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ search: 'amoxicilina' }));
    });
  });
});
