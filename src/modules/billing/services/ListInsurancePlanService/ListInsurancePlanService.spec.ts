import { InsurancePlan, InsurancePlanType } from '@/modules/billing/entities/InsurancePlan';
import {
  InsurancePlansRepository,
  IInsurancePlansRepository,
} from '@/modules/billing/repositories/InsurancePlansRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListInsurancePlanService } from './IListInsurancePlanService';
import { ListInsurancePlanService } from './ListInsurancePlanService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeInsurancePlan(overrides: Partial<InsurancePlan> = {}): InsurancePlan {
  return {
    id: 'uuid-plan-001',
    name: 'Unimed Standard',
    ansCode: '12345',
    type: InsurancePlanType.PRIVATE,
    contractNumber: 'CTR-001',
    isActive: true,
    waitingPeriods: [],
    hospitalizations: [],
    bills: [],
    coverages: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListInsurancePlanService', () => {
  let insurancePlansRepository: IInsurancePlansRepository;
  let service: IListInsurancePlanService;

  beforeEach(() => {
    vi.restoreAllMocks();

    insurancePlansRepository = new InsurancePlansRepository();

    service = new ListInsurancePlanService(insurancePlansRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando existem planos de saúde cadastrados', () => {
    beforeEach(() => {
      vi.spyOn(insurancePlansRepository, 'list').mockResolvedValue([
        makeInsurancePlan(),
        makeInsurancePlan({ id: 'uuid-plan-002', name: 'Bradesco Saúde Plus' }),
      ]);
    });

    it('deve retornar a lista de planos', async () => {
      const result = await service.execute();

      expect(result).toHaveLength(2);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const plans = [makeInsurancePlan(), makeInsurancePlan({ id: 'uuid-plan-002' })];
      vi.spyOn(insurancePlansRepository, 'list').mockResolvedValue(plans);

      const result = await service.execute();

      expect(result).toStrictEqual(plans);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute();

      expect(insurancePlansRepository.list).toHaveBeenCalledTimes(1);
    });

    it('deve chamar list sem parâmetros', async () => {
      await service.execute();

      expect(insurancePlansRepository.list).toHaveBeenCalledWith();
    });
  });

  // ── Lista vazia ──────────────────────────────────────────────────────────────
  describe('quando não existem planos cadastrados', () => {
    beforeEach(() => {
      vi.spyOn(insurancePlansRepository, 'list').mockResolvedValue([]);
    });

    it('deve retornar lista vazia', async () => {
      const result = await service.execute();

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Tipos de plano ────────────────────────────────────────────────────────────
  describe('tipos de plano retornados', () => {
    it.each([
      [InsurancePlanType.PUBLIC, 'público'],
      [InsurancePlanType.PRIVATE, 'privado'],
      [InsurancePlanType.SELF_PAY, 'particular'],
    ])('deve retornar plano do tipo %s (%s) sem transformação', async (type) => {
      vi.spyOn(insurancePlansRepository, 'list').mockResolvedValue([makeInsurancePlan({ type })]);

      const result = await service.execute();

      expect(result[0].type).toBe(type);
    });
  });
});
