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

import { IListMedicationAlertsServiceService } from './IListMedicationAlertsServiceService';
import { ListMedicationAlertsServiceService } from './ListMedicationAlertsServiceService';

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

describe('ListMedicationAlertsServiceService', () => {
  let medicationsRepository: IMedicationsRepository;
  let batchRepository: IBatchRepository;
  let service: IListMedicationAlertsServiceService;

  beforeEach(() => {
    vi.restoreAllMocks();
    medicationsRepository = new MedicationsRepository();
    batchRepository = new BatchRepository();
    service = new ListMedicationAlertsServiceService(medicationsRepository, batchRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem alertas', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'listLowStock').mockResolvedValue([makeMedication()]);
      vi.spyOn(batchRepository, 'listExpiringUntil').mockResolvedValue([makeBatch()]);
      vi.spyOn(batchRepository, 'listBlocked').mockResolvedValue([makeBatch({ isBlocked: true })]);
    });

    it('deve retornar as chaves lowStock, expiring e blocked', async () => {
      const result = await service.execute();

      expect(result).toHaveProperty('lowStock');
      expect(result).toHaveProperty('expiring');
      expect(result).toHaveProperty('blocked');
    });

    it('deve retornar os medicamentos com estoque baixo em lowStock', async () => {
      const result = await service.execute();

      expect(result.lowStock).toHaveLength(1);
    });

    it('deve retornar os lotes a vencer em expiring', async () => {
      const result = await service.execute();

      expect(result.expiring).toHaveLength(1);
    });

    it('deve retornar os lotes bloqueados em blocked', async () => {
      const result = await service.execute();

      expect(result.blocked).toHaveLength(1);
      expect(result.blocked[0].isBlocked).toBe(true);
    });

    it('deve chamar listLowStock sem argumentos', async () => {
      await service.execute();

      expect(medicationsRepository.listLowStock).toHaveBeenCalledWith();
    });

    it('deve chamar listBlocked sem argumentos', async () => {
      await service.execute();

      expect(batchRepository.listBlocked).toHaveBeenCalledWith();
    });

    it('deve chamar listExpiringUntil com uma instância de Date', async () => {
      await service.execute();

      expect(batchRepository.listExpiringUntil).toHaveBeenCalledWith(expect.any(Date));
    });

    it('deve chamar os três repositórios exatamente uma vez cada', async () => {
      await service.execute();

      expect(medicationsRepository.listLowStock).toHaveBeenCalledTimes(1);
      expect(batchRepository.listExpiringUntil).toHaveBeenCalledTimes(1);
      expect(batchRepository.listBlocked).toHaveBeenCalledTimes(1);
    });
  });

  // ── Sem alertas ───────────────────────────────────────────────────────────────
  describe('quando não há alertas', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'listLowStock').mockResolvedValue([]);
      vi.spyOn(batchRepository, 'listExpiringUntil').mockResolvedValue([]);
      vi.spyOn(batchRepository, 'listBlocked').mockResolvedValue([]);
    });

    it('deve retornar todas as chaves como listas vazias', async () => {
      const result = await service.execute();

      expect(result.lowStock).toStrictEqual([]);
      expect(result.expiring).toStrictEqual([]);
      expect(result.blocked).toStrictEqual([]);
    });
  });

  // ── Data de alerta calculada a 30 dias ────────────────────────────────────────
  describe('cálculo da data de alerta', () => {
    it('deve passar para listExpiringUntil uma data aproximadamente 30 dias no futuro', async () => {
      vi.spyOn(medicationsRepository, 'listLowStock').mockResolvedValue([]);
      vi.spyOn(batchRepository, 'listExpiringUntil').mockResolvedValue([]);
      vi.spyOn(batchRepository, 'listBlocked').mockResolvedValue([]);

      await service.execute();

      const callArg: Date = vi.mocked(batchRepository.listExpiringUntil).mock.calls[0][0];
      const now = new Date();
      const diffDays = Math.round((callArg.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      expect(diffDays).toBe(30);
    });
  });
});
