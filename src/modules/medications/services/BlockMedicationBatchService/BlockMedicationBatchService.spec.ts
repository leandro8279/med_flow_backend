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

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IBlockMedicationBatchService } from './IBlockMedicationBatchService';
import { BlockMedicationBatchService } from './BlockMedicationBatchService';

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
    expirationDate: new Date('2027-01-01T00:00:00.000Z'),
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
  overrides: Partial<IBlockMedicationBatchService.Params> = {},
): IBlockMedicationBatchService.Params => ({
  batchId: 'uuid-batch-001',
  medicationId: 'uuid-med-001',
  reason: 'Suspeita de contaminação',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('BlockMedicationBatchService', () => {
  let batchRepository: IBatchRepository;
  let medicationsRepository: IMedicationsRepository;
  let service: IBlockMedicationBatchService;

  beforeEach(() => {
    vi.restoreAllMocks();
    batchRepository = new BatchRepository();
    medicationsRepository = new MedicationsRepository();
    service = new BlockMedicationBatchService(batchRepository, medicationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando lote e medicamento existem e pertencem um ao outro', () => {
    beforeEach(() => {
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch());
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());
      vi.spyOn(batchRepository, 'update').mockResolvedValue(
        makeBatch({ isBlocked: true, blockReason: 'Suspeita de contaminação' }),
      );
    });

    it('deve retornar o lote atualizado', async () => {
      const result = await service.execute(makeParams());

      expect(result.isBlocked).toBe(true);
    });

    it('deve atualizar o lote com isBlocked = true', async () => {
      await service.execute(makeParams());

      expect(batchRepository.update).toHaveBeenCalledWith(
        'uuid-batch-001',
        expect.objectContaining({ isBlocked: true }),
      );
    });

    it('deve atualizar o lote com o motivo informado', async () => {
      await service.execute(makeParams({ reason: 'Resultado de análise reprovado' }));

      expect(batchRepository.update).toHaveBeenCalledWith(
        'uuid-batch-001',
        expect.objectContaining({ blockReason: 'Resultado de análise reprovado' }),
      );
    });

    it('deve usar o id do lote encontrado para atualizar', async () => {
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch({ id: 'uuid-batch-real' }));

      await service.execute(makeParams());

      expect(batchRepository.update).toHaveBeenCalledWith('uuid-batch-real', expect.anything());
    });
  });

  // ── Motivo padrão quando reason não fornecido ─────────────────────────────────
  describe('quando reason não é fornecido', () => {
    it('deve usar o motivo padrão "Bloqueado manualmente"', async () => {
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch());
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());
      vi.spyOn(batchRepository, 'update').mockResolvedValue(makeBatch());

      await service.execute({ batchId: 'uuid-batch-001', medicationId: 'uuid-med-001', reason: undefined as any });

      expect(batchRepository.update).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ blockReason: 'Bloqueado manualmente' }),
      );
    });
  });

  // ── Lote não encontrado ───────────────────────────────────────────────────────
  describe('quando o lote não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve consultar o medicamento quando lote não existe', async () => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicationsRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Lote não pertence ao medicamento ─────────────────────────────────────────
  describe('quando o lote não pertence ao medicamento informado', () => {
    beforeEach(() => {
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(
        makeBatch({ medicationId: 'uuid-med-outro' }),
      );
    });

    it('deve lançar BusinessRuleError com code BATCH_MISMATCH', async () => {
      await expect(service.execute(makeParams({ medicationId: 'uuid-med-001' }))).rejects.toMatchObject({
        code: 'BATCH_MISMATCH',
      });
    });

    it('não deve consultar o medicamento quando há mismatch', async () => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(medicationsRepository.findById).not.toHaveBeenCalled();
    });

    it('não deve atualizar o lote quando há mismatch', async () => {
      vi.spyOn(batchRepository, 'update').mockResolvedValue(makeBatch());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(batchRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Medicamento não encontrado ────────────────────────────────────────────────
  describe('quando o medicamento não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch());
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('não deve atualizar o lote quando medicamento não existe', async () => {
      vi.spyOn(batchRepository, 'update').mockResolvedValue(makeBatch());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(batchRepository.update).not.toHaveBeenCalled();
    });
  });
});
