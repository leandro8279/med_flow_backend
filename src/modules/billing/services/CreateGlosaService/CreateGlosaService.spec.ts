import { Glosa, GlosaStatus } from '@/modules/billing/entities/Glosa';
import { GlosaRepository, IGlosaRepository } from '@/modules/billing/repositories/GlosaRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateGlosaService } from './ICreateGlosaService';
import { CreateGlosaService } from './CreateGlosaService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeGlosa(overrides: Partial<Glosa> = {}): Glosa {
  return {
    id: 'uuid-glosa-001',
    billId: 'uuid-bill-001',
    bill: null as any,
    billItemId: null,
    reason: 'Procedimento não coberto pelo plano',
    amount: 150,
    status: GlosaStatus.PENDING,
    contestedAt: null,
    resolvedAt: null,
    resolution: null,
    contestedBy: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<ICreateGlosaService.Params> = {}): ICreateGlosaService.Params => ({
  billId: 'uuid-bill-001',
  reason: 'Procedimento não coberto pelo plano',
  amount: 150,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateGlosaService', () => {
  let glosaRepository: IGlosaRepository;
  let service: ICreateGlosaService;

  beforeEach(() => {
    vi.restoreAllMocks();

    glosaRepository = new GlosaRepository();

    service = new CreateGlosaService(glosaRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(glosaRepository, 'create').mockResolvedValue(makeGlosa());
    });

    it('deve retornar a glosa criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({
        id: 'uuid-glosa-001',
        billId: 'uuid-bill-001',
        reason: 'Procedimento não coberto pelo plano',
        amount: 150,
        status: GlosaStatus.PENDING,
      });
    });

    it('deve delegar a criação ao glosaRepository com os params recebidos', async () => {
      await service.execute(makeParams());

      expect(glosaRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          billId: 'uuid-bill-001',
          reason: 'Procedimento não coberto pelo plano',
          amount: 150,
        }),
      );
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(glosaRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve repassar billItemId ao repositório quando fornecido', async () => {
      vi.spyOn(glosaRepository, 'create').mockResolvedValue(makeGlosa({ billItemId: 'uuid-item-001' }));

      await service.execute(makeParams({ billItemId: 'uuid-item-001' }));

      expect(glosaRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ billItemId: 'uuid-item-001' }),
      );
    });

    it('deve repassar os params completos sem modificação ao repositório', async () => {
      const params = makeParams({
        billId: 'uuid-bill-002',
        reason: 'Código TUSS divergente',
        amount: 300,
        billItemId: 'uuid-item-002',
      });

      await service.execute(params);

      expect(glosaRepository.create).toHaveBeenCalledWith(params);
    });
  });

  // ── Sem billItemId ───────────────────────────────────────────────────────────
  describe('quando billItemId não é fornecido', () => {
    it('deve criar a glosa sem billItemId', async () => {
      vi.spyOn(glosaRepository, 'create').mockResolvedValue(makeGlosa({ billItemId: null }));

      const result = await service.execute(makeParams());

      expect(result.billItemId).toBeNull();
    });

    it('deve repassar os params sem incluir billItemId quando ausente', async () => {
      vi.spyOn(glosaRepository, 'create').mockResolvedValue(makeGlosa());

      const params = makeParams();
      await service.execute(params);

      expect(glosaRepository.create).toHaveBeenCalledWith(params);
    });
  });

  // ── Diferentes valores de glosa ──────────────────────────────────────────────
  describe('criação de glosas com diferentes valores', () => {
    it.each([
      ['Procedimento não coberto', 100],
      ['Código divergente', 250.5],
      ['Carência não cumprida', 500],
    ])('deve criar glosa com reason "%s" e amount %i', async (reason, amount) => {
      vi.spyOn(glosaRepository, 'create').mockResolvedValue(makeGlosa({ reason, amount }));

      const result = await service.execute(makeParams({ reason, amount }));

      expect(glosaRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ reason, amount }),
      );
      expect(result.reason).toBe(reason);
      expect(result.amount).toBe(amount);
    });
  });

  // ── Retorno do repositório ───────────────────────────────────────────────────
  describe('retorno da glosa criada', () => {
    it('deve retornar exatamente o que o repositório retornar', async () => {
      const glosa = makeGlosa({ id: 'uuid-glosa-custom', amount: 999 });
      vi.spyOn(glosaRepository, 'create').mockResolvedValue(glosa);

      const result = await service.execute(makeParams());

      expect(result).toBe(glosa);
    });
  });
});
