import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';
import {
  WardsRepository,
  IWardsRepository,
} from '@/modules/hospitalizations/repositories/WardsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListWardService } from './IListWardService';
import { ListWardService } from './ListWardService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeBed(overrides: Partial<Bed> = {}): Bed {
  return {
    id: 'uuid-bed-001',
    wardId: 'uuid-ward-001',
    ward: null as any,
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

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListWardService', () => {
  let wardsRepository: IWardsRepository;
  let service: IListWardService;

  beforeEach(() => {
    vi.restoreAllMocks();

    wardsRepository = new WardsRepository();

    service = new ListWardService(wardsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem alas cadastradas', () => {
    it('deve retornar a lista de alas com bedSummary', async () => {
      vi.spyOn(wardsRepository, 'list').mockResolvedValue([makeWard({ beds: [] })]);

      const result = await service.execute();

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('bedSummary');
    });

    it('deve chamar list exatamente uma vez', async () => {
      vi.spyOn(wardsRepository, 'list').mockResolvedValue([]);

      await service.execute();

      expect(wardsRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem alas', () => {
    it('deve retornar lista vazia', async () => {
      vi.spyOn(wardsRepository, 'list').mockResolvedValue([]);

      const result = await service.execute();

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Cálculo do bedSummary ─────────────────────────────────────────────────────
  describe('cálculo do bedSummary', () => {
    it('deve contar total de leitos corretamente', async () => {
      const beds = [
        makeBed({ status: BedStatus.AVAILABLE }),
        makeBed({ id: 'uuid-bed-002', status: BedStatus.OCCUPIED }),
        makeBed({ id: 'uuid-bed-003', status: BedStatus.CLEANING }),
      ];

      vi.spyOn(wardsRepository, 'list').mockResolvedValue([makeWard({ beds })]);

      const result = await service.execute();

      expect(result[0].bedSummary.total).toBe(3);
    });

    it('deve contar leitos disponíveis corretamente', async () => {
      const beds = [
        makeBed({ status: BedStatus.AVAILABLE }),
        makeBed({ id: 'uuid-bed-002', status: BedStatus.AVAILABLE }),
        makeBed({ id: 'uuid-bed-003', status: BedStatus.OCCUPIED }),
      ];

      vi.spyOn(wardsRepository, 'list').mockResolvedValue([makeWard({ beds })]);

      const result = await service.execute();

      expect(result[0].bedSummary.available).toBe(2);
    });

    it('deve contar leitos ocupados corretamente', async () => {
      const beds = [
        makeBed({ status: BedStatus.AVAILABLE }),
        makeBed({ id: 'uuid-bed-002', status: BedStatus.OCCUPIED }),
        makeBed({ id: 'uuid-bed-003', status: BedStatus.OCCUPIED }),
      ];

      vi.spyOn(wardsRepository, 'list').mockResolvedValue([makeWard({ beds })]);

      const result = await service.execute();

      expect(result[0].bedSummary.occupied).toBe(2);
    });

    it('deve contar leitos em limpeza corretamente', async () => {
      const beds = [
        makeBed({ status: BedStatus.CLEANING }),
        makeBed({ id: 'uuid-bed-002', status: BedStatus.CLEANING }),
      ];

      vi.spyOn(wardsRepository, 'list').mockResolvedValue([makeWard({ beds })]);

      const result = await service.execute();

      expect(result[0].bedSummary.cleaning).toBe(2);
    });

    it('deve contar leitos em manutenção corretamente', async () => {
      const beds = [
        makeBed({ status: BedStatus.MAINTENANCE }),
        makeBed({ id: 'uuid-bed-002', status: BedStatus.AVAILABLE }),
      ];

      vi.spyOn(wardsRepository, 'list').mockResolvedValue([makeWard({ beds })]);

      const result = await service.execute();

      expect(result[0].bedSummary.maintenance).toBe(1);
    });

    it('deve retornar zeros quando a ala não tem leitos', async () => {
      vi.spyOn(wardsRepository, 'list').mockResolvedValue([makeWard({ beds: [] })]);

      const result = await service.execute();

      expect(result[0].bedSummary).toStrictEqual({
        total: 0,
        available: 0,
        occupied: 0,
        cleaning: 0,
        maintenance: 0,
      });
    });

    it('deve calcular bedSummary independentemente para cada ala', async () => {
      const bedsA = [makeBed({ status: BedStatus.AVAILABLE }), makeBed({ id: 'uuid-bed-002', status: BedStatus.OCCUPIED })];
      const bedsB = [makeBed({ id: 'uuid-bed-003', status: BedStatus.CLEANING })];

      vi.spyOn(wardsRepository, 'list').mockResolvedValue([
        makeWard({ id: 'uuid-ward-001', beds: bedsA }),
        makeWard({ id: 'uuid-ward-002', beds: bedsB }),
      ]);

      const result = await service.execute();

      expect(result[0].bedSummary.total).toBe(2);
      expect(result[1].bedSummary.total).toBe(1);
      expect(result[1].bedSummary.cleaning).toBe(1);
    });
  });
});
