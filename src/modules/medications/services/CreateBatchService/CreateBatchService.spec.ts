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

import { NotFoundError } from '@/shared/errors/AppError';

import dayjs from 'dayjs';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateBatchService } from './ICreateBatchService';
import { CreateBatchService } from './CreateBatchService';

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
    remainingQuantity: 100,
    manufacturingDate: null,
    expirationDate: new Date('2027-06-01T00:00:00.000Z'),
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
    currentStock: 0,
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
  overrides: Partial<ICreateBatchService.Params> = {},
): ICreateBatchService.Params => ({
  medicationId: 'uuid-med-001',
  batchNumber: 'LOT-2026-001',
  quantity: 100,
  expirationDate: dayjs().add(90, 'day').format('YYYY-MM-DD'),
  purchasePrice: 5.5,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateBatchService', () => {
  let batchRepository: IBatchRepository;
  let medicationsRepository: IMedicationsRepository;
  let service: ICreateBatchService;

  beforeEach(() => {
    vi.restoreAllMocks();
    batchRepository = new BatchRepository();
    medicationsRepository = new MedicationsRepository();
    service = new CreateBatchService(batchRepository, medicationsRepository);
  });

  // ── Caso feliz — sem aviso de vencimento próximo ───────────────────────────────
  describe('quando medicamento existe e lote não está prestes a vencer', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());
      vi.spyOn(batchRepository, 'create').mockResolvedValue(makeBatch());
      vi.spyOn(medicationsRepository, 'increment').mockResolvedValue(undefined);
    });

    it('deve retornar o lote criado', async () => {
      const result = await service.execute(makeParams());

      expect(result.batch).toMatchObject({ id: 'uuid-batch-001' });
    });

    it('deve retornar lista de warnings vazia', async () => {
      const result = await service.execute(makeParams());

      expect(result.warnings).toHaveLength(0);
    });

    it('deve criar o lote com os params corretos', async () => {
      await service.execute(makeParams({ quantity: 200, batchNumber: 'LOT-XYZ' }));

      expect(batchRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ quantity: 200, batchNumber: 'LOT-XYZ', remainingQuantity: 200 }),
      );
    });

    it('deve usar remainingQuantity igual a quantity', async () => {
      await service.execute(makeParams({ quantity: 150 }));

      expect(batchRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ quantity: 150, remainingQuantity: 150 }),
      );
    });

    it('deve incrementar o estoque do medicamento com a quantidade do lote', async () => {
      await service.execute(makeParams({ quantity: 100 }));

      expect(medicationsRepository.increment).toHaveBeenCalledWith('uuid-med-001', 100);
    });

    it('deve usar o id do medicamento encontrado para o lote e o incremento', async () => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication({ id: 'uuid-med-real' }));

      await service.execute(makeParams());

      expect(batchRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ medicationId: 'uuid-med-real' }),
      );
      expect(medicationsRepository.increment).toHaveBeenCalledWith('uuid-med-real', expect.any(Number));
    });

    it('deve converter expirationDate de string para Date', async () => {
      await service.execute(makeParams({ expirationDate: '2027-01-01' }));

      expect(batchRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ expirationDate: expect.any(Date) }),
      );
    });

    it('deve converter manufacturingDate de string para Date quando fornecido', async () => {
      await service.execute(makeParams({ manufacturingDate: '2026-01-01' }));

      expect(batchRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ manufacturingDate: expect.any(Date) }),
      );
    });
  });

  // ── Aviso de vencimento próximo ───────────────────────────────────────────────
  describe('quando o lote vence em 30 dias ou menos', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());
      vi.spyOn(batchRepository, 'create').mockResolvedValue(makeBatch());
      vi.spyOn(medicationsRepository, 'increment').mockResolvedValue(undefined);
    });

    it('deve retornar warning BATCH_EXPIRING_SOON quando expira em exatamente 30 dias', async () => {
      const expirationDate = dayjs().add(30, 'day').format('YYYY-MM-DD');

      const result = await service.execute(makeParams({ expirationDate }));

      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].code).toBe('BATCH_EXPIRING_SOON');
    });

    it('deve retornar warning BATCH_EXPIRING_SOON quando expira amanhã', async () => {
      const expirationDate = dayjs().add(1, 'day').format('YYYY-MM-DD');

      const result = await service.execute(makeParams({ expirationDate }));

      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0].code).toBe('BATCH_EXPIRING_SOON');
    });

    it('não deve retornar warning quando expira em 32 dias', async () => {
      const expirationDate = dayjs().add(32, 'day').format('YYYY-MM-DD');

      const result = await service.execute(makeParams({ expirationDate }));

      expect(result.warnings).toHaveLength(0);
    });

    it('deve criar o lote mesmo quando há warning de vencimento', async () => {
      const expirationDate = dayjs().add(10, 'day').format('YYYY-MM-DD');

      await service.execute(makeParams({ expirationDate }));

      expect(batchRepository.create).toHaveBeenCalledTimes(1);
    });
  });

  // ── Medicamento não encontrado ────────────────────────────────────────────────
  describe('quando o medicamento não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve criar o lote quando medicamento não existe', async () => {
      vi.spyOn(batchRepository, 'create').mockResolvedValue(makeBatch());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(batchRepository.create).not.toHaveBeenCalled();
    });

    it('não deve incrementar o estoque quando medicamento não existe', async () => {
      vi.spyOn(medicationsRepository, 'increment').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicationsRepository.increment).not.toHaveBeenCalled();
    });
  });
});
