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

import { IDischargeHospitalizationService } from './IDischargeHospitalizationService';
import { DischargeHospitalizationService } from './DischargeHospitalizationService';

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
    id: 'uuid-bed-001',
    wardId: 'uuid-ward-001',
    ward: null as any,
    number: '101',
    type: BedType.STANDARD,
    status: BedStatus.OCCUPIED,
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
  overrides: Partial<IDischargeHospitalizationService.Params> = {},
): IDischargeHospitalizationService.Params => ({
  userId: 'uuid-user-001',
  hospitalizationId: 'uuid-hosp-001',
  dischargeReason: 'Alta médica por melhora clínica',
  dischargeCondition: 'IMPROVED',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('DischargeHospitalizationService', () => {
  let hospitalizationsRepository: IHospitalizationsRepository;
  let bedsRepository: IBedsRepository;
  let service: IDischargeHospitalizationService;

  beforeEach(() => {
    vi.restoreAllMocks();

    hospitalizationsRepository = new HospitalizationsRepository();
    bedsRepository = new BedsRepository();

    service = new DischargeHospitalizationService(hospitalizationsRepository, bedsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando a internação está ativa', () => {
    beforeEach(() => {
      vi.spyOn(hospitalizationsRepository, 'findById').mockResolvedValue(makeHospitalization());
      vi.spyOn(hospitalizationsRepository, 'update').mockResolvedValue(
        makeHospitalization({ status: HospitalizationStatus.DISCHARGED, dischargedAt: new Date() }),
      );
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed({ status: BedStatus.CLEANING }));
    });

    it('deve retornar a internação com status DISCHARGED', async () => {
      const result = await service.execute(makeParams());

      expect(result.status).toBe(HospitalizationStatus.DISCHARGED);
    });

    it('deve atualizar a internação com status DISCHARGED', async () => {
      await service.execute(makeParams());

      expect(hospitalizationsRepository.update).toHaveBeenCalledWith(
        'uuid-hosp-001',
        expect.objectContaining({ status: HospitalizationStatus.DISCHARGED }),
      );
    });

    it('deve atualizar a internação com dischargedAt como instância de Date', async () => {
      await service.execute(makeParams());

      expect(hospitalizationsRepository.update).toHaveBeenCalledWith(
        'uuid-hosp-001',
        expect.objectContaining({ dischargedAt: expect.any(Date) }),
      );
    });

    it('deve atualizar a internação com dischargedBy igual ao userId', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(hospitalizationsRepository.update).toHaveBeenCalledWith(
        'uuid-hosp-001',
        expect.objectContaining({ dischargedBy: 'uuid-user-001' }),
      );
    });

    it('deve atualizar a internação com dischargeReason correto', async () => {
      await service.execute(makeParams({ dischargeReason: 'Alta a pedido' }));

      expect(hospitalizationsRepository.update).toHaveBeenCalledWith(
        'uuid-hosp-001',
        expect.objectContaining({ dischargeReason: 'Alta a pedido' }),
      );
    });

    it('deve atualizar o leito para status CLEANING', async () => {
      await service.execute(makeParams());

      expect(bedsRepository.update).toHaveBeenCalledWith(
        'uuid-bed-001',
        expect.objectContaining({ status: BedStatus.CLEANING }),
      );
    });

    it('deve usar o bedId da internação para atualizar o leito', async () => {
      vi.spyOn(hospitalizationsRepository, 'findById').mockResolvedValue(
        makeHospitalization({ bedId: 'uuid-bed-abc' }),
      );

      await service.execute(makeParams());

      expect(bedsRepository.update).toHaveBeenCalledWith('uuid-bed-abc', expect.anything());
    });

    it('deve consultar a internação pelo hospitalizationId recebido', async () => {
      await service.execute(makeParams({ hospitalizationId: 'uuid-hosp-001' }));

      expect(hospitalizationsRepository.findById).toHaveBeenCalledWith('uuid-hosp-001');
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

    it('não deve atualizar internação quando não existe', async () => {
      vi.spyOn(hospitalizationsRepository, 'update').mockResolvedValue(makeHospitalization());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(hospitalizationsRepository.update).not.toHaveBeenCalled();
    });

    it('não deve atualizar leito quando internação não existe', async () => {
      vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(bedsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Internação já encerrada ───────────────────────────────────────────────────
  describe.each([HospitalizationStatus.DISCHARGED, HospitalizationStatus.TRANSFERRED])(
    'quando a internação está com status %s',
    (status) => {
      beforeEach(() => {
        vi.spyOn(hospitalizationsRepository, 'findById').mockResolvedValue(makeHospitalization({ status }));
      });

      it('deve lançar BusinessRuleError com code ALREADY_DISCHARGED', async () => {
        await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'ALREADY_DISCHARGED' });
      });

      it('não deve atualizar internação já encerrada', async () => {
        vi.spyOn(hospitalizationsRepository, 'update').mockResolvedValue(makeHospitalization());

        await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

        expect(hospitalizationsRepository.update).not.toHaveBeenCalled();
      });

      it('não deve atualizar leito quando internação já encerrada', async () => {
        vi.spyOn(bedsRepository, 'update').mockResolvedValue(makeBed());

        await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

        expect(bedsRepository.update).not.toHaveBeenCalled();
      });
    },
  );
});
