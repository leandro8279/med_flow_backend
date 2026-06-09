import { Medication } from '@/modules/medications/entities/Medication';
import {
  IMedicationsRepository,
  MedicationsRepository,
} from '@/modules/medications/repositories/MedicationsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateMedicationService } from './ICreateMedicationService';
import { CreateMedicationService } from './CreateMedicationService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeMedication(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'uuid-med-001',
    name: 'Dipirona',
    genericName: 'Dipirona sódica',
    activeIngredient: 'Metamizol sódico',
    concentration: '500mg',
    pharmaceuticalForm: 'Comprimido',
    manufacturer: 'EMS',
    anvisa: '1234567890123',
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
  overrides: Partial<ICreateMedicationService.Params> = {},
): ICreateMedicationService.Params => ({
  name: 'Dipirona',
  isControlled: false,
  minStock: 50,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateMedicationService', () => {
  let medicationsRepository: IMedicationsRepository;
  let service: ICreateMedicationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    medicationsRepository = new MedicationsRepository();
    service = new CreateMedicationService(medicationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(medicationsRepository, 'create').mockResolvedValue(makeMedication());
    });

    it('deve retornar o medicamento criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-med-001', name: 'Dipirona' });
    });

    it('deve delegar ao repositório com os params recebidos', async () => {
      await service.execute(makeParams({ name: 'Amoxicilina', isControlled: false, minStock: 30 }));

      expect(medicationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Amoxicilina', isControlled: false, minStock: 30 }),
      );
    });

    it('deve repassar campos opcionais ao repositório quando fornecidos', async () => {
      await service.execute(
        makeParams({ genericName: 'Amoxicilina triidratada', concentration: '500mg', pharmaceuticalForm: 'Cápsula' }),
      );

      expect(medicationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          genericName: 'Amoxicilina triidratada',
          concentration: '500mg',
          pharmaceuticalForm: 'Cápsula',
        }),
      );
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(medicationsRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve retornar exatamente o que o repositório retornar', async () => {
      const med = makeMedication({ id: 'uuid-med-xyz' });
      vi.spyOn(medicationsRepository, 'create').mockResolvedValue(med);

      const result = await service.execute(makeParams());

      expect(result).toBe(med);
    });
  });

  // ── Medicamento controlado ────────────────────────────────────────────────────
  describe('quando o medicamento é controlado', () => {
    it('deve criar medicamento controlado com controlledClass', async () => {
      vi.spyOn(medicationsRepository, 'create').mockResolvedValue(
        makeMedication({ isControlled: true, controlledClass: 'C1' }),
      );

      await service.execute(makeParams({ isControlled: true, controlledClass: 'C1' }));

      expect(medicationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ isControlled: true, controlledClass: 'C1' }),
      );
    });
  });
});
