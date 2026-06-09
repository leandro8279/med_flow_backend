import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';
import {
  WardsRepository,
  IWardsRepository,
} from '@/modules/hospitalizations/repositories/WardsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateWardService } from './ICreateWardService';
import { CreateWardService } from './CreateWardService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeWard(overrides: Partial<Ward> = {}): Ward {
  return {
    id: 'uuid-ward-001',
    name: 'Enfermaria Geral',
    type: WardType.GENERAL,
    floor: 1,
    building: 'Bloco A',
    isActive: true,
    beds: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<ICreateWardService.Params> = {}): ICreateWardService.Params => ({
  name: 'Enfermaria Geral',
  type: WardType.GENERAL,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateWardService', () => {
  let wardsRepository: IWardsRepository;
  let service: ICreateWardService;

  beforeEach(() => {
    vi.restoreAllMocks();

    wardsRepository = new WardsRepository();

    service = new CreateWardService(wardsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(wardsRepository, 'create').mockResolvedValue(makeWard());
    });

    it('deve retornar a ala criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-ward-001', name: 'Enfermaria Geral' });
    });

    it('deve delegar a criação ao repositório com os params recebidos', async () => {
      await service.execute(makeParams({ name: 'UTI Adulto', type: WardType.ICU }));

      expect(wardsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'UTI Adulto', type: WardType.ICU }),
      );
    });

    it('deve repassar floor quando fornecido', async () => {
      await service.execute(makeParams({ floor: 3 }));

      expect(wardsRepository.create).toHaveBeenCalledWith(expect.objectContaining({ floor: 3 }));
    });

    it('deve repassar building quando fornecido', async () => {
      await service.execute(makeParams({ building: 'Bloco B' }));

      expect(wardsRepository.create).toHaveBeenCalledWith(expect.objectContaining({ building: 'Bloco B' }));
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(wardsRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve retornar exatamente o que o repositório retornar', async () => {
      const ward = makeWard({ id: 'uuid-ward-xyz', name: 'Pediatria' });
      vi.spyOn(wardsRepository, 'create').mockResolvedValue(ward);

      const result = await service.execute(makeParams());

      expect(result).toBe(ward);
    });
  });

  // ── Tipos de ala ──────────────────────────────────────────────────────────────
  describe('tipos de ala', () => {
    beforeEach(() => {
      vi.spyOn(wardsRepository, 'create').mockResolvedValue(makeWard());
    });

    it.each([
      WardType.GENERAL,
      WardType.ICU,
      WardType.PEDIATRIC,
      WardType.MATERNITY,
      WardType.SURGICAL,
      WardType.EMERGENCY,
      WardType.PSYCHIATRIC,
    ])('deve criar ala do tipo %s', async (type) => {
      await service.execute(makeParams({ type }));

      expect(wardsRepository.create).toHaveBeenCalledWith(expect.objectContaining({ type }));
    });
  });
});
