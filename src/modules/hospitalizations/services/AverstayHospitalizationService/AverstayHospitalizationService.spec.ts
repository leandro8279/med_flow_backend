import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';
import {
  HospitalizationsRepository,
  IHospitalizationsRepository,
} from '@/modules/hospitalizations/repositories/HospitalizationsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAverstayHospitalizationService } from './IAverstayHospitalizationService';
import { AverstayHospitalizationService } from './AverstayHospitalizationService';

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

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AverstayHospitalizationService', () => {
  let hospitalizationsRepository: IHospitalizationsRepository;
  let service: IAverstayHospitalizationService;

  beforeEach(() => {
    vi.restoreAllMocks();

    hospitalizationsRepository = new HospitalizationsRepository();

    service = new AverstayHospitalizationService(hospitalizationsRepository);
  });

  // ── Nenhuma internação ativa ──────────────────────────────────────────────────
  describe('quando não há internações ativas', () => {
    beforeEach(() => {
      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([]);
    });

    it('deve retornar lista vazia e total zero', async () => {
      const result = await service.execute();

      expect(result.hospitalizations).toHaveLength(0);
      expect(result.meta.total).toBe(0);
    });
  });

  // ── Sem excesso de diárias ────────────────────────────────────────────────────
  describe('quando nenhuma internação está com excesso de diárias', () => {
    it('deve tratar authorizedDays null como zero e incluir internação com dias decorridos', async () => {
      const now = new Date();
      const admittedAt = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000); // 2 dias atrás

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({ admittedAt, authorizedDays: null }),
      ]);

      const result = await service.execute();

      // authorizedDays ?? 0 → daysOver = 2 - 0 = 2 > 0, então é incluída
      expect(result.hospitalizations).toHaveLength(1);
      expect(result.hospitalizations[0].daysOver).toBe(2);
    });

    it('deve retornar lista vazia quando dias autorizados ainda não venceram', async () => {
      const now = new Date();
      const admittedAt = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000); // 3 dias atrás

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({ admittedAt, authorizedDays: 5 }),
      ]);

      const result = await service.execute();

      expect(result.hospitalizations).toHaveLength(0);
    });

    it('deve retornar lista vazia quando daysOver é exatamente zero', async () => {
      const now = new Date();
      const admittedAt = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000); // exatos 5 dias

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({ admittedAt, authorizedDays: 5 }),
      ]);

      const result = await service.execute();

      expect(result.hospitalizations).toHaveLength(0);
    });
  });

  // ── Com excesso de diárias ────────────────────────────────────────────────────
  describe('quando há internações com excesso de diárias', () => {
    it('deve retornar internação com daysOver calculado corretamente', async () => {
      const now = new Date();
      const admittedAt = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 dias atrás

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({ admittedAt, authorizedDays: 5 }),
      ]);

      const result = await service.execute();

      expect(result.hospitalizations).toHaveLength(1);
      expect(result.hospitalizations[0].daysOver).toBe(2);
      expect(result.hospitalizations[0].elapsedDays).toBe(7);
    });

    it('deve incluir elapsedDays no resultado', async () => {
      const now = new Date();
      const admittedAt = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({ admittedAt, authorizedDays: 3 }),
      ]);

      const result = await service.execute();

      expect(result.hospitalizations[0].elapsedDays).toBe(10);
    });

    it('deve atualizar meta.total com a quantidade de internações em excesso', async () => {
      const now = new Date();
      const admittedAt = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({ id: 'uuid-hosp-001', admittedAt, authorizedDays: 5 }),
        makeHospitalization({ id: 'uuid-hosp-002', admittedAt, authorizedDays: 5 }),
      ]);

      const result = await service.execute();

      expect(result.meta.total).toBe(2);
      expect(result.hospitalizations).toHaveLength(2);
    });
  });

  // ── Ordenação por daysOver desc ───────────────────────────────────────────────
  describe('ordenação por daysOver decrescente', () => {
    it('deve retornar as internações ordenadas por daysOver do maior para o menor', async () => {
      const now = new Date();

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({
          id: 'uuid-hosp-pouco',
          admittedAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
          authorizedDays: 5,
        }),
        makeHospitalization({
          id: 'uuid-hosp-muito',
          admittedAt: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
          authorizedDays: 5,
        }),
        makeHospitalization({
          id: 'uuid-hosp-medio',
          admittedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
          authorizedDays: 5,
        }),
      ]);

      const result = await service.execute();

      expect(result.hospitalizations[0].id).toBe('uuid-hosp-muito');
      expect(result.hospitalizations[1].id).toBe('uuid-hosp-medio');
      expect(result.hospitalizations[2].id).toBe('uuid-hosp-pouco');
    });
  });

  // ── Filtragem mista ───────────────────────────────────────────────────────────
  describe('quando há mistura de internações com e sem excesso', () => {
    it('deve incluir apenas as que têm daysOver > 0', async () => {
      const now = new Date();

      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([
        makeHospitalization({
          id: 'uuid-hosp-ok',
          admittedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
          authorizedDays: 5,
        }),
        makeHospitalization({
          id: 'uuid-hosp-over',
          admittedAt: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000),
          authorizedDays: 5,
        }),
      ]);

      const result = await service.execute();

      expect(result.hospitalizations).toHaveLength(1);
      expect(result.hospitalizations[0].id).toBe('uuid-hosp-over');
      expect(result.meta.total).toBe(1);
    });
  });

  // ── Chamada ao repositório ────────────────────────────────────────────────────
  describe('chamada ao repositório', () => {
    it('deve chamar findActiveHospitalizations exatamente uma vez', async () => {
      vi.spyOn(hospitalizationsRepository, 'findActiveHospitalizations').mockResolvedValue([]);

      await service.execute();

      expect(hospitalizationsRepository.findActiveHospitalizations).toHaveBeenCalledTimes(1);
    });
  });
});
