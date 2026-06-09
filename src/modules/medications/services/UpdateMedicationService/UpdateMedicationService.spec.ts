import { Medication } from '@/modules/medications/entities/Medication';
import {
  IMedicationsRepository,
  MedicationsRepository,
} from '@/modules/medications/repositories/MedicationsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IUpdateMedicationService } from './IUpdateMedicationService';
import { UpdateMedicationService } from './UpdateMedicationService';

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
  overrides: Partial<IUpdateMedicationService.Params> = {},
): IUpdateMedicationService.Params => ({
  id: 'uuid-med-001',
  isControlled: false,
  minStock: 50,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('UpdateMedicationService', () => {
  let medicationsRepository: IMedicationsRepository;
  let service: IUpdateMedicationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    medicationsRepository = new MedicationsRepository();
    service = new UpdateMedicationService(medicationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o medicamento existe', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());
      vi.spyOn(medicationsRepository, 'update').mockResolvedValue(
        makeMedication({ name: 'Dipirona Gotas', minStock: 100 }),
      );
    });

    it('deve retornar o medicamento atualizado', async () => {
      const result = await service.execute(makeParams({ name: 'Dipirona Gotas' }));

      expect(result).toMatchObject({ id: 'uuid-med-001' });
    });

    it('deve chamar update com o id do medicamento encontrado', async () => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication({ id: 'uuid-med-real' }));

      await service.execute(makeParams());

      expect(medicationsRepository.update).toHaveBeenCalledWith('uuid-med-real', expect.anything());
    });

    it('deve repassar todos os params ao repositório', async () => {
      await service.execute(makeParams({ name: 'Ibuprofeno', minStock: 80, isControlled: false }));

      expect(medicationsRepository.update).toHaveBeenCalledWith(
        'uuid-med-001',
        expect.objectContaining({ name: 'Ibuprofeno', minStock: 80, isControlled: false }),
      );
    });

    it('deve chamar findById com o id recebido', async () => {
      await service.execute(makeParams({ id: 'uuid-med-001' }));

      expect(medicationsRepository.findById).toHaveBeenCalledWith('uuid-med-001');
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(medicationsRepository.update).toHaveBeenCalledTimes(1);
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

    it('não deve chamar update quando medicamento não existe', async () => {
      vi.spyOn(medicationsRepository, 'update').mockResolvedValue(makeMedication());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicationsRepository.update).not.toHaveBeenCalled();
    });
  });
});
