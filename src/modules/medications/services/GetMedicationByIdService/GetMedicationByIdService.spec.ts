import { Medication } from '@/modules/medications/entities/Medication';
import {
  IMedicationsRepository,
  MedicationsRepository,
} from '@/modules/medications/repositories/MedicationsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetMedicationByIdService } from './IGetMedicationByIdService';
import { GetMedicationByIdService } from './GetMedicationByIdService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeMedication(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'uuid-med-001',
    name: 'Dipirona',
    genericName: 'Dipirona sódica',
    activeIngredient: null,
    concentration: '500mg',
    pharmaceuticalForm: 'Comprimido',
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
  overrides: Partial<IGetMedicationByIdService.Params> = {},
): IGetMedicationByIdService.Params => ({
  medicationId: 'uuid-med-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetMedicationByIdService', () => {
  let medicationsRepository: IMedicationsRepository;
  let service: IGetMedicationByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();
    medicationsRepository = new MedicationsRepository();
    service = new GetMedicationByIdService(medicationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o medicamento existe', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'findByIdWithAvailableBatches').mockResolvedValue(makeMedication());
    });

    it('deve retornar o medicamento encontrado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-med-001', name: 'Dipirona' });
    });

    it('deve buscar o medicamento pelo medicationId usando findByIdWithAvailableBatches', async () => {
      await service.execute(makeParams({ medicationId: 'uuid-med-001' }));

      expect(medicationsRepository.findByIdWithAvailableBatches).toHaveBeenCalledWith('uuid-med-001');
    });

    it('deve chamar findByIdWithAvailableBatches e não findById', async () => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());

      await service.execute(makeParams());

      expect(medicationsRepository.findByIdWithAvailableBatches).toHaveBeenCalledTimes(1);
      expect(medicationsRepository.findById).not.toHaveBeenCalled();
    });

    it('deve retornar exatamente o que o repositório retornar', async () => {
      const med = makeMedication({ batches: [{ id: 'uuid-batch-001' } as any] });
      vi.spyOn(medicationsRepository, 'findByIdWithAvailableBatches').mockResolvedValue(med);

      const result = await service.execute(makeParams());

      expect(result).toBe(med);
    });
  });

  // ── Medicamento não encontrado ────────────────────────────────────────────────
  describe('quando o medicamento não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'findByIdWithAvailableBatches').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
