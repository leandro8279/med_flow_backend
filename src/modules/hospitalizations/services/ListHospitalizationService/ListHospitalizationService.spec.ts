import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';
import {
  HospitalizationsRepository,
  IHospitalizationsRepository,
} from '@/modules/hospitalizations/repositories/HospitalizationsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListHospitalizationService } from './IListHospitalizationService';
import { ListHospitalizationService } from './ListHospitalizationService';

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

const makeParams = (overrides: Partial<IListHospitalizationService.Params> = {}): IListHospitalizationService.Params => ({
  page: 1,
  limit: 10,
  patientId: 'uuid-patient-001',
  status: HospitalizationStatus.ACTIVE,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListHospitalizationService', () => {
  let hospitalizationsRepository: IHospitalizationsRepository;
  let service: IListHospitalizationService;

  beforeEach(() => {
    vi.restoreAllMocks();

    hospitalizationsRepository = new HospitalizationsRepository();

    service = new ListHospitalizationService(hospitalizationsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem internações para listar', () => {
    beforeEach(() => {
      vi.spyOn(hospitalizationsRepository, 'list').mockResolvedValue({
        hospitalizations: [makeHospitalization(), makeHospitalization({ id: 'uuid-hosp-002' })],
        total: 2,
      });
    });

    it('deve retornar a lista de internações e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.hospitalizations).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve repassar os params diretamente ao repositório', async () => {
      const params = makeParams({
        page: 2,
        limit: 5,
        patientId: 'uuid-patient-002',
        status: HospitalizationStatus.DISCHARGED,
      });

      await service.execute(params);

      expect(hospitalizationsRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repoResult = { hospitalizations: [makeHospitalization()], total: 1 };
      vi.spyOn(hospitalizationsRepository, 'list').mockResolvedValue(repoResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repoResult);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(hospitalizationsRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem internações', () => {
    it('deve retornar lista vazia e total zero', async () => {
      vi.spyOn(hospitalizationsRepository, 'list').mockResolvedValue({ hospitalizations: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result.hospitalizations).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ── Filtros e paginação ───────────────────────────────────────────────────────
  describe('filtros e paginação', () => {
    beforeEach(() => {
      vi.spyOn(hospitalizationsRepository, 'list').mockResolvedValue({ hospitalizations: [], total: 0 });
    });

    it.each([
      HospitalizationStatus.ACTIVE,
      HospitalizationStatus.DISCHARGED,
      HospitalizationStatus.TRANSFERRED,
    ])('deve repassar status %s ao repositório', async (status) => {
      await service.execute(makeParams({ status }));

      expect(hospitalizationsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ status }));
    });

    it.each([
      [1, 10],
      [2, 25],
      [3, 5],
    ])('deve repassar page %i e limit %i ao repositório', async (page, limit) => {
      await service.execute(makeParams({ page, limit }));

      expect(hospitalizationsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ page, limit }));
    });
  });
});
