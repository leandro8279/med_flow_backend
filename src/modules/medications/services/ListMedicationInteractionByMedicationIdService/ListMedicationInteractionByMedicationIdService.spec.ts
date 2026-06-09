import { InteractionSeverity, MedicationInteraction } from '@/modules/medications/entities/MedicationInteraction';
import {
  IMedicationInteractionsRepository,
  MedicationInteractionsRepository,
} from '@/modules/medications/repositories/MedicationInteractionsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListMedicationInteractionByMedicationIdService } from './IListMedicationInteractionByMedicationIdService';
import { ListMedicationInteractionByMedicationIdService } from './ListMedicationInteractionByMedicationIdService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeInteraction(overrides: Partial<MedicationInteraction> = {}): MedicationInteraction {
  return {
    id: 'uuid-interaction-001',
    medication1Id: 'uuid-med-001',
    medication1: null as any,
    medication2Id: 'uuid-med-002',
    medication2: null as any,
    severity: InteractionSeverity.MODERATE,
    description: 'Pode causar aumento do risco de sangramento.',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IListMedicationInteractionByMedicationIdService.Params> = {},
): IListMedicationInteractionByMedicationIdService.Params => ({
  medicationId: 'uuid-med-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListMedicationInteractionByMedicationIdService', () => {
  let medicationInteractionsRepository: IMedicationInteractionsRepository;
  let service: IListMedicationInteractionByMedicationIdService;

  beforeEach(() => {
    vi.restoreAllMocks();
    medicationInteractionsRepository = new MedicationInteractionsRepository();
    service = new ListMedicationInteractionByMedicationIdService(medicationInteractionsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem interações', () => {
    beforeEach(() => {
      vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue([
        makeInteraction(),
        makeInteraction({ id: 'uuid-interaction-002', severity: InteractionSeverity.SEVERE }),
      ]);
    });

    it('deve retornar a lista de interações', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve chamar listByMedicationId com o medicationId recebido', async () => {
      await service.execute(makeParams({ medicationId: 'uuid-med-001' }));

      expect(medicationInteractionsRepository.listByMedicationId).toHaveBeenCalledWith('uuid-med-001');
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const interactions = [makeInteraction(), makeInteraction({ id: 'uuid-interaction-002' })];
      vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue(interactions);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(interactions);
    });

    it('deve chamar listByMedicationId exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(medicationInteractionsRepository.listByMedicationId).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem interações para o medicamento', () => {
    it('deve retornar lista vazia', async () => {
      vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue([]);

      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Severidades ───────────────────────────────────────────────────────────────
  describe('retorno de severidades', () => {
    it.each([
      InteractionSeverity.MILD,
      InteractionSeverity.MODERATE,
      InteractionSeverity.SEVERE,
      InteractionSeverity.CONTRAINDICATED,
    ])('deve retornar interações com severidade %s', async (severity) => {
      vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue([
        makeInteraction({ severity }),
      ]);

      const result = await service.execute(makeParams());

      expect(result[0].severity).toBe(severity);
    });
  });
});
