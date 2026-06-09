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
    id: 'uuid-interact-001',
    medication1Id: 'uuid-med-001',
    medication1: null as any,
    medication2Id: 'uuid-med-002',
    medication2: null as any,
    severity: InteractionSeverity.MODERATE,
    description: 'Pode aumentar o risco de sangramento',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IListMedicationInteractionByMedicationIdService.Params> = {},
): IListMedicationInteractionByMedicationIdService.Params => ({
  id: 'uuid-med-001',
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
  describe('quando existem interações para o medicamento', () => {
    beforeEach(() => {
      vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue([
        makeInteraction(),
        makeInteraction({ id: 'uuid-interact-002', severity: InteractionSeverity.SEVERE }),
      ]);
    });

    it('deve retornar a lista de interações', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve repassar o id do medicamento ao repositório', async () => {
      await service.execute(makeParams({ id: 'uuid-med-999' }));

      expect(medicationInteractionsRepository.listByMedicationId).toHaveBeenCalledWith('uuid-med-999');
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repoResult = [makeInteraction()];
      vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue(repoResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repoResult);
    });

    it('deve chamar listByMedicationId exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(medicationInteractionsRepository.listByMedicationId).toHaveBeenCalledTimes(1);
    });
  });

  // ── Sem interações ────────────────────────────────────────────────────────────
  describe('quando não existem interações para o medicamento', () => {
    it('deve retornar lista vazia', async () => {
      vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue([]);

      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Diferentes severidades ────────────────────────────────────────────────────
  describe('diferentes severidades de interação', () => {
    it.each(Object.values(InteractionSeverity))(
      'deve retornar interação com severidade %s corretamente',
      async (severity) => {
        vi.spyOn(medicationInteractionsRepository, 'listByMedicationId').mockResolvedValue([
          makeInteraction({ severity }),
        ]);

        const result = await service.execute(makeParams());

        expect(result[0].severity).toBe(severity);
      },
    );
  });
});
