import { Medication } from '@/modules/medications/entities/Medication';
import {
  IMedicationsRepository,
  MedicationsRepository,
} from '@/modules/medications/repositories/MedicationsRepository';
import { Batch } from '@/modules/pharmacies/entities/Batch';
import {
  BatchRepository,
  IBatchRepository,
} from '@/modules/pharmacies/repositories/BatchRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListMedicationStockAlertsService } from './IListMedicationStockAlertsService';
import { ListMedicationStockAlertsService } from './ListMedicationStockAlertsService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeBatch(overrides: Partial<Batch> = {}): Batch {
  return {
    id: 'uuid-batch-001',
    medicationId: 'uuid-med-001',
    medication: null as any,
    batchNumber: 'LOT-2026-001',
    supplierId: null,
    supplier: null,
    quantity: 100,
    remainingQuantity: 80,
    manufacturingDate: null,
    expirationDate: new Date('2026-07-01T00:00:00.000Z'),
    purchasePrice: 5.5,
    isBlocked: false,
    blockReason: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    dispensationItems: [],
    ...overrides,
  };
}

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
    currentStock: 10,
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

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListMedicationStockAlertsService', () => {
  let batchRepository: IBatchRepository;
  let medicationsRepository: IMedicationsRepository;
  let service: IListMedicationStockAlertsService;

  beforeEach(() => {
    vi.restoreAllMocks();
    batchRepository = new BatchRepository();
    medicationsRepository = new MedicationsRepository();
    service = new ListMedicationStockAlertsService(batchRepository, medicationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem alertas', () => {
    beforeEach(() => {
      vi.spyOn(batchRepository, 'listExpiringBatches').mockResolvedValue([makeBatch()]);
      vi.spyOn(batchRepository, 'listBlockedBatches').mockResolvedValue([makeBatch({ isBlocked: true })]);
      vi.spyOn(medicationsRepository, 'listLowStock').mockResolvedValue([makeMedication()]);
    });

    it('deve retornar expiring, blocked e lowStock', async () => {
      const result = await service.execute();

      expect(result).toHaveProperty('expiring');
      expect(result).toHaveProperty('blocked');
      expect(result).toHaveProperty('lowStock');
    });

    it('deve retornar os lotes vencendo na chave expiring', async () => {
      const result = await service.execute();

      expect(result.expiring).toHaveLength(1);
    });

    it('deve retornar os lotes bloqueados na chave blocked', async () => {
      const result = await service.execute();

      expect(result.blocked).toHaveLength(1);
    });

    it('deve retornar os medicamentos com estoque baixo na chave lowStock', async () => {
      const result = await service.execute();

      expect(result.lowStock).toHaveLength(1);
    });

    it('deve chamar listExpiringBatches com uma instância de Date', async () => {
      await service.execute();

      expect(batchRepository.listExpiringBatches).toHaveBeenCalledWith(expect.any(Date));
    });

    it('deve chamar listBlockedBatches sem argumentos', async () => {
      await service.execute();

      expect(batchRepository.listBlockedBatches).toHaveBeenCalledWith();
    });

    it('deve chamar listLowStock sem argumentos', async () => {
      await service.execute();

      expect(medicationsRepository.listLowStock).toHaveBeenCalledWith();
    });

    it('deve chamar os três repositórios exatamente uma vez cada', async () => {
      await service.execute();

      expect(batchRepository.listExpiringBatches).toHaveBeenCalledTimes(1);
      expect(batchRepository.listBlockedBatches).toHaveBeenCalledTimes(1);
      expect(medicationsRepository.listLowStock).toHaveBeenCalledTimes(1);
    });
  });

  // ── Sem alertas ───────────────────────────────────────────────────────────────
  describe('quando não há alertas', () => {
    beforeEach(() => {
      vi.spyOn(batchRepository, 'listExpiringBatches').mockResolvedValue([]);
      vi.spyOn(batchRepository, 'listBlockedBatches').mockResolvedValue([]);
      vi.spyOn(medicationsRepository, 'listLowStock').mockResolvedValue([]);
    });

    it('deve retornar todas as chaves como listas vazias', async () => {
      const result = await service.execute();

      expect(result.expiring).toStrictEqual([]);
      expect(result.blocked).toStrictEqual([]);
      expect(result.lowStock).toStrictEqual([]);
    });
  });

  // ── alertDate calculado a 30 dias ─────────────────────────────────────────────
  describe('cálculo da data de alerta', () => {
    it('deve passar para listExpiringBatches uma data aproximadamente 30 dias no futuro', async () => {
      vi.spyOn(batchRepository, 'listExpiringBatches').mockResolvedValue([]);
      vi.spyOn(batchRepository, 'listBlockedBatches').mockResolvedValue([]);
      vi.spyOn(medicationsRepository, 'listLowStock').mockResolvedValue([]);

      await service.execute();

      const callArg: Date = vi.mocked(batchRepository.listExpiringBatches).mock.calls[0][0];
      const now = new Date();
      const diffDays = Math.round((callArg.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      expect(diffDays).toBe(30);
    });
  });
});
