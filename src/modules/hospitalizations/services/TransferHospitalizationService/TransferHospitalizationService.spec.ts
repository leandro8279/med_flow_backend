import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';
import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';
import {
  BedsRepository,
  IBedsRepository,
} from '@/modules/hospitalizations/repositories/BedsRepository';
import {
  BedTransfersRepository,
  IBedTransfersRepository,
} from '@/modules/hospitalizations/repositories/BedTransfersRepository';
import {
  HospitalizationsRepository,
  IHospitalizationsRepository,
} from '@/modules/hospitalizations/repositories/HospitalizationsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ITransferHospitalizationService } from './ITransferHospitalizationService';
import { TransferHospitalizationService } from './TransferHospitalizationService';

// ── Factories ────────────────────────────────────────────────────────────────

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

function makeBed(overrides: Partial<Bed> = {}): Bed {
  return {
    id: 'uuid-bed-002',
    wardId: 'uuid-ward-001',
    ward: null as any,
    number: '102',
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

const makeParams = (
  overrides: Partial<ITransferHospitalizationService.Params> = {},
): ITransferHospitalizationService.Params => ({
  hospitalizationId: 'uuid-hosp-001',
  toBedId: 'uuid-bed-002',
  userId: 'uuid-user-001',
  reason: 'Transferência para UTI',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('TransferHospitalizationService', () => {
  let hospitalizationsRepository: IHospitalizationsRepository;
  let bedsRepository: IBedsRepository;
  let bedTransfersRepository: IBedTransfersRepository;
  let service: ITransferHospitalizationService;

  beforeEach(() => {
    vi.restoreAllMocks();

    hospitalizationsRepository = new HospitalizationsRepository();
    bedsRepository = new BedsRepository();
    bedTransfersRepository = new BedTransfersRepository();

    service = new TransferHospitalizationService(
      hospitalizationsRepository,
      bedsRepository,
      bedTransfersRepository,
    );
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando internação existe e leito de destino está disponível', () => {
    beforeEach(() => {
      vi.spyOn(hospitalizationsRepository, 'findById')
        .mockResolvedValueOnce(makeHospitalization())
        .mockResolvedValueOnce(makeHospitalization({ bedId: 'uuid-bed-002' }));
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status: BedStatus.AVAILABLE }));
      vi.spyOn(hospitalizationsRepository, 'update').mockResolvedValue(makeHospitalization());
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());
      vi.spyOn(bedTransfersRepository, 'create').mockResolvedValue({} as any);
    });

    it('deve retornar a internação atualizada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-hosp-001' });
    });

    it('deve atualizar a internação com o novo bedId', async () => {
      await service.execute(makeParams({ toBedId: 'uuid-bed-002' }));

      expect(hospitalizationsRepository.update).toHaveBeenCalledWith(
        'uuid-hosp-001',
        expect.objectContaining({ bedId: 'uuid-bed-002' }),
      );
    });

    it('deve atualizar o leito de origem para status CLEANING', async () => {
      await service.execute(makeParams());

      expect(bedsRepository.update).toHaveBeenCalledWith(
        'uuid-bed-001',
        expect.objectContaining({ status: BedStatus.CLEANING }),
      );
    });

    it('deve atualizar o leito de destino para status OCCUPIED', async () => {
      await service.execute(makeParams());

      expect(bedsRepository.update).toHaveBeenCalledWith(
        'uuid-bed-002',
        expect.objectContaining({ status: BedStatus.OCCUPIED }),
      );
    });

    it('deve registrar a transferência com os dados corretos', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001', reason: 'Transferência para UTI' }));

      expect(bedTransfersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          toBedId: 'uuid-bed-002',
          fromBedId: 'uuid-bed-001',
          hospitalizationId: 'uuid-hosp-001',
          transferredBy: 'uuid-user-001',
          reason: 'Transferência para UTI',
        }),
      );
    });

    it('deve buscar a internação atualizada com relação ward ao final', async () => {
      await service.execute(makeParams());

      expect(hospitalizationsRepository.findById).toHaveBeenLastCalledWith(
        'uuid-hosp-001',
        expect.objectContaining({ ward: true }),
      );
    });
  });

  // ── Internação não encontrada ─────────────────────────────────────────────────
  describe('quando a internação não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(hospitalizationsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve consultar o leito de destino quando internação não existe', async () => {
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(bedsRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Leito de destino não disponível ──────────────────────────────────────────
  describe('quando o leito de destino não existe', () => {
    beforeEach(() => {
      vi.spyOn(hospitalizationsRepository, 'findById').mockResolvedValue(makeHospitalization());
      vi.spyOn(bedsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar BusinessRuleError com code BED_UNAVAILABLE', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BED_UNAVAILABLE' });
    });
  });

  describe.each([BedStatus.OCCUPIED, BedStatus.CLEANING, BedStatus.MAINTENANCE, BedStatus.RESERVED])(
    'quando o leito de destino está com status %s',
    (status) => {
      beforeEach(() => {
        vi.spyOn(hospitalizationsRepository, 'findById').mockResolvedValue(makeHospitalization());
        vi.spyOn(bedsRepository, 'findById').mockResolvedValue(makeBed({ status }));
      });

      it('deve lançar BusinessRuleError com code BED_UNAVAILABLE', async () => {
        await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BED_UNAVAILABLE' });
      });

      it('não deve registrar a transferência quando leito não está disponível', async () => {
        vi.spyOn(bedTransfersRepository, 'create').mockResolvedValue({} as any);

        await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

        expect(bedTransfersRepository.create).not.toHaveBeenCalled();
      });
    },
  );
});
