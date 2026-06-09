import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';
import {
  BedsRepository,
  IBedsRepository,
} from '@/modules/hospitalizations/repositories/BedsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListBedService } from './IListBedService';
import { ListBedService } from './ListBedService';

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

function makeBed(overrides: Partial<Bed> = {}): Bed {
  return {
    id: 'uuid-bed-001',
    wardId: 'uuid-ward-001',
    ward: makeWard(),
    number: '101',
    type: BedType.STANDARD,
    status: BedStatus.AVAILABLE,
    isActive: true,
    hospitalizations: [],
    transfersFrom: [],
    transfersTo: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IListBedService.Params> = {}): IListBedService.Params => ({
  wardId: 'uuid-ward-001',
  type: BedType.STANDARD,
  status: BedStatus.AVAILABLE,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListBedService', () => {
  let bedsRepository: IBedsRepository;
  let service: IListBedService;

  beforeEach(() => {
    vi.restoreAllMocks();

    bedsRepository = new BedsRepository();

    service = new ListBedService(bedsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem leitos para listar', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'list').mockResolvedValue([
        makeBed(),
        makeBed({ id: 'uuid-bed-002', number: '102' }),
      ]);
    });

    it('deve retornar a lista de leitos', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve repassar os params diretamente ao repositório', async () => {
      const params = makeParams({ type: BedType.ICU, status: BedStatus.OCCUPIED, wardId: 'uuid-ward-002' });

      await service.execute(params);

      expect(bedsRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const beds = [makeBed(), makeBed({ id: 'uuid-bed-002' })];
      vi.spyOn(bedsRepository, 'list').mockResolvedValue(beds);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(beds);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(bedsRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem leitos', () => {
    it('deve retornar lista vazia', async () => {
      vi.spyOn(bedsRepository, 'list').mockResolvedValue([]);

      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Filtros ───────────────────────────────────────────────────────────────────
  describe('filtros', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'list').mockResolvedValue([]);
    });

    it.each([BedStatus.AVAILABLE, BedStatus.OCCUPIED, BedStatus.CLEANING, BedStatus.MAINTENANCE, BedStatus.RESERVED])(
      'deve repassar status %s ao repositório',
      async (status) => {
        await service.execute(makeParams({ status }));

        expect(bedsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ status }));
      },
    );

    it.each([BedType.STANDARD, BedType.ICU, BedType.ISOLATION, BedType.PEDIATRIC, BedType.MATERNITY])(
      'deve repassar type %s ao repositório',
      async (type) => {
        await service.execute(makeParams({ type }));

        expect(bedsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ type }));
      },
    );

    it('deve repassar wardId ao repositório', async () => {
      await service.execute(makeParams({ wardId: 'uuid-ward-abc' }));

      expect(bedsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ wardId: 'uuid-ward-abc' }));
    });
  });
});
