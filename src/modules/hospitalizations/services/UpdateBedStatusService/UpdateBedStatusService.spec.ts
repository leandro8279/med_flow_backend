import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';
import {
  BedsRepository,
  IBedsRepository,
} from '@/modules/hospitalizations/repositories/BedsRepository';
import {
  HospitalizationsRepository,
  IHospitalizationsRepository,
} from '@/modules/hospitalizations/repositories/HospitalizationsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IUpdateBedStatusService } from './IUpdateBedStatusService';
import { UpdateBedStatusService } from './UpdateBedStatusService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeBed(overrides: Partial<Bed> = {}): Bed {
  return {
    id: 'uuid-bed-001',
    wardId: 'uuid-ward-001',
    ward: null as any,
    number: '101',
    type: BedType.STANDARD,
    status: BedStatus.CLEANING,
    isActive: true,
    hospitalizations: [],
    transfersFrom: [],
    transfersTo: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeHospitalization(overrides: Partial<Hospitalization> = {}): Hospitalization {
  return {
    id: 'uuid-hosp-001',
    patientId: 'uuid-patient-001',
    patient: null as any,
    bedId: 'uuid-bed-001',
    bed: null as any,
    admittingDoctorId: 'uuid-user-001',
    admittingDoctor: null as any,
    admittedAt: new Date('2026-01-01T00:00:00.000Z'),
    authorizedDays: null,
    insurancePlanId: null,
    insurancePlan: null as any,
    status: HospitalizationStatus.ACTIVE,
    diagnosisAtAdmission: null,
    dischargedAt: null,
    dischargedBy: null,
    dischargeReason: null,
    dischargeCondition: null,
    dailyRate: 500,
    bedTransfers: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IUpdateBedStatusService.Params> = {}): IUpdateBedStatusService.Params => ({
  bedId: 'uuid-bed-001',
  status: BedStatus.AVAILABLE,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('UpdateBedStatusService', () => {
  let bedsRepository: IBedsRepository;
  let hospitalizationsRepository: IHospitalizationsRepository;
  let service: IUpdateBedStatusService;

  beforeEach(() => {
    vi.restoreAllMocks();

    bedsRepository = new BedsRepository();
    hospitalizationsRepository = new HospitalizationsRepository();

    service = new UpdateBedStatusService(bedsRepository, hospitalizationsRepository);
  });

  // ── Caso feliz — leito não ocupado ────────────────────────────────────────────
  describe('quando o leito não está ocupado', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status: BedStatus.CLEANING }));
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed({ status: BedStatus.AVAILABLE }));
    });

    it('deve retornar o leito com o novo status', async () => {
      const result = await service.execute(makeParams({ status: BedStatus.AVAILABLE }));

      expect(result.status).toBe(BedStatus.AVAILABLE);
    });

    it('deve chamar update com o novo status', async () => {
      await service.execute(makeParams({ status: BedStatus.MAINTENANCE }));

      expect(bedsRepository.update).toHaveBeenCalledWith(
        'uuid-bed-001',
        expect.objectContaining({ status: BedStatus.MAINTENANCE }),
      );
    });

    it('deve usar o id do leito retornado pelo repositório', async () => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ id: 'uuid-bed-real' }));

      await service.execute(makeParams());

      expect(bedsRepository.update).toHaveBeenCalledWith('uuid-bed-real', expect.anything());
    });

    it('não deve verificar internações ativas para leito não ocupado', async () => {
      vi.spyOn(hospitalizationsRepository, 'findByBedId').mockResolvedValue(makeHospitalization());

      await service.execute(makeParams({ status: BedStatus.AVAILABLE }));

      expect(hospitalizationsRepository.findByBedId).not.toHaveBeenCalled();
    });
  });

  // ── Leito OCCUPIED → outro status sem internação ativa ───────────────────────
  describe('quando o leito está OCCUPIED mas não há internação ativa', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status: BedStatus.OCCUPIED }));
      vi.spyOn(hospitalizationsRepository, 'findByBedId').mockResolvedValue(null);
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed({ status: BedStatus.CLEANING }));
    });

    it('deve atualizar o status sem lançar erro', async () => {
      await expect(service.execute(makeParams({ status: BedStatus.CLEANING }))).resolves.not.toThrow();
    });

    it('deve chamar update com o novo status', async () => {
      await service.execute(makeParams({ status: BedStatus.CLEANING }));

      expect(bedsRepository.update).toHaveBeenCalledWith(
        'uuid-bed-001',
        expect.objectContaining({ status: BedStatus.CLEANING }),
      );
    });
  });

  // ── Leito OCCUPIED com internação ativa ───────────────────────────────────────
  describe('quando o leito está OCCUPIED com internação ativa', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status: BedStatus.OCCUPIED }));
      vi.spyOn(hospitalizationsRepository, 'findByBedId').mockResolvedValue(makeHospitalization());
    });

    it('deve lançar BusinessRuleError com code BED_OCCUPIED', async () => {
      await expect(service.execute(makeParams({ status: BedStatus.CLEANING }))).rejects.toMatchObject({
        code: 'BED_OCCUPIED',
      });
    });

    it('não deve atualizar o leito quando há internação ativa', async () => {
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());

      await expect(service.execute(makeParams({ status: BedStatus.CLEANING }))).rejects.toThrowError(BusinessRuleError);

      expect(bedsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Mantendo OCCUPIED → OCCUPIED (não verifica internações) ──────────────────
  describe('quando o leito está OCCUPIED e o novo status também é OCCUPIED', () => {
    it('não deve verificar internações ativas', async () => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status: BedStatus.OCCUPIED }));
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed({ status: BedStatus.OCCUPIED }));
      vi.spyOn(hospitalizationsRepository, 'findByBedId').mockResolvedValue(makeHospitalization());

      await service.execute(makeParams({ status: BedStatus.OCCUPIED }));

      expect(hospitalizationsRepository.findByBedId).not.toHaveBeenCalled();
    });
  });

  // ── Leito não encontrado ──────────────────────────────────────────────────────
  describe('quando o leito não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve chamar update quando leito não existe', async () => {
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(bedsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Todos os status permitidos ────────────────────────────────────────────────
  describe('transições de status válidas a partir de leito em CLEANING', () => {
    beforeEach(() => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status: BedStatus.CLEANING }));
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());
    });

    it.each([BedStatus.AVAILABLE, BedStatus.MAINTENANCE, BedStatus.RESERVED])(
      'deve atualizar para status %s sem erro',
      async (status) => {
        await expect(service.execute(makeParams({ status }))).resolves.not.toThrow();
      },
    );
  });
});
