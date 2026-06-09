import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';
import {
  BedsRepository,
  IBedsRepository,
} from '@/modules/hospitalizations/repositories/BedsRepository';
import {
  WardsRepository,
  IWardsRepository,
} from '@/modules/hospitalizations/repositories/WardsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateBedService } from './ICreateBedService';
import { CreateBedService } from './CreateBedService';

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

const makeParams = (overrides: Partial<ICreateBedService.Params> = {}): ICreateBedService.Params => ({
  wardId: 'uuid-ward-001',
  number: '101',
  type: BedType.STANDARD,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateBedService', () => {
  let bedsRepository: IBedsRepository;
  let wardsRepository: IWardsRepository;
  let service: ICreateBedService;

  beforeEach(() => {
    vi.restoreAllMocks();

    bedsRepository = new BedsRepository();
    wardsRepository = new WardsRepository();

    service = new CreateBedService(bedsRepository, wardsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando a ala existe e o número de leito está disponível', () => {
    beforeEach(() => {
      vi.spyOn(wardsRepository, 'findById').mockResolvedValue(makeWard());
      vi.spyOn(bedsRepository, 'findByWartIdAndNumber').mockResolvedValue(null);
      vi.spyOn(bedsRepository, 'create').mockResolvedValue(makeBed());
    });

    it('deve retornar o leito criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-bed-001', wardId: 'uuid-ward-001', number: '101' });
    });

    it('deve criar o leito com os params corretos', async () => {
      await service.execute(makeParams({ type: BedType.ICU, number: '202' }));

      expect(bedsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ wardId: 'uuid-ward-001', number: '202', type: BedType.ICU }),
      );
    });

    it('deve verificar a ala pelo wardId recebido', async () => {
      await service.execute(makeParams({ wardId: 'uuid-ward-001' }));

      expect(wardsRepository.findById).toHaveBeenCalledWith('uuid-ward-001');
    });

    it('deve verificar duplicidade com wardId e number corretos', async () => {
      await service.execute(makeParams({ wardId: 'uuid-ward-001', number: '101' }));

      expect(bedsRepository.findByWartIdAndNumber).toHaveBeenCalledWith('uuid-ward-001', '101');
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(bedsRepository.create).toHaveBeenCalledTimes(1);
    });
  });

  // ── Ala não encontrada ────────────────────────────────────────────────────────
  describe('quando a ala não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(wardsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve verificar duplicidade de número quando a ala não existe', async () => {
      vi.spyOn(bedsRepository, 'findByWartIdAndNumber').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(bedsRepository.findByWartIdAndNumber).not.toHaveBeenCalled();
    });

    it('não deve criar o leito quando a ala não existe', async () => {
      vi.spyOn(bedsRepository, 'create').mockResolvedValue(makeBed());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(bedsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Número de leito já existe ─────────────────────────────────────────────────
  describe('quando o número de leito já existe na ala', () => {
    beforeEach(() => {
      vi.spyOn(wardsRepository, 'findById').mockResolvedValue(makeWard());
      vi.spyOn(bedsRepository, 'findByWartIdAndNumber').mockResolvedValue(makeBed());
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code BED_NUMBER_EXISTS', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BED_NUMBER_EXISTS' });
    });

    it('não deve criar o leito quando o número já existe', async () => {
      vi.spyOn(bedsRepository, 'create').mockResolvedValue(makeBed());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(bedsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Tipos de leito ────────────────────────────────────────────────────────────
  describe('tipos de leito', () => {
    beforeEach(() => {
      vi.spyOn(wardsRepository, 'findById').mockResolvedValue(makeWard());
      vi.spyOn(bedsRepository, 'findByWartIdAndNumber').mockResolvedValue(null);
      vi.spyOn(bedsRepository, 'create').mockResolvedValue(makeBed());
    });

    it.each([BedType.STANDARD, BedType.ICU, BedType.ISOLATION, BedType.PEDIATRIC, BedType.MATERNITY])(
      'deve criar leito do tipo %s',
      async (type) => {
        await service.execute(makeParams({ type }));

        expect(bedsRepository.create).toHaveBeenCalledWith(expect.objectContaining({ type }));
      },
    );
  });
});
