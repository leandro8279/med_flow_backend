import { Bill, BillStatus } from '@/modules/billing/entities/Bill';
import { BillsRepository, IBillsRepository } from '@/modules/billing/repositories/BillsRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListBillService } from './IListBillService';
import { ListBillService } from './ListBillService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: 'uuid-bill-001',
    patientId: 'uuid-patient-001',
    patient: null as any,
    hospitalizationId: null,
    hospitalization: null,
    insurancePlanId: null,
    insurancePlan: null,
    status: BillStatus.OPEN,
    totalAmount: 1000,
    discountAmount: 0,
    discountApprovedBy: null,
    paidAmount: 0,
    paidAt: null,
    nfseNumber: null,
    tissGuideNumber: null,
    closedAt: null,
    items: [],
    glosas: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IListBillService.Params> = {}): IListBillService.Params => ({
  page: 1,
  limit: 10,
  status: BillStatus.OPEN,
  patientId: 'uuid-patient-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListBillService', () => {
  let billsRepository: IBillsRepository;
  let service: IListBillService;

  beforeEach(() => {
    vi.restoreAllMocks();

    billsRepository = new BillsRepository();

    service = new ListBillService(billsRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando existem contas para listar', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'list').mockResolvedValue({
        bills: [makeBill(), makeBill({ id: 'uuid-bill-002' })],
        total: 2,
      });
    });

    it('deve retornar a lista de contas e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.bills).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve repassar os params diretamente ao repositório', async () => {
      const params = makeParams({ page: 2, limit: 5, status: BillStatus.PAID, patientId: 'uuid-patient-002' });

      await service.execute(params);

      expect(billsRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(billsRepository.list).toHaveBeenCalledTimes(1);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repositoryResult = { bills: [makeBill()], total: 1 };
      vi.spyOn(billsRepository, 'list').mockResolvedValue(repositoryResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repositoryResult);
    });
  });

  // ── Lista vazia ──────────────────────────────────────────────────────────────
  describe('quando não existem contas', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'list').mockResolvedValue({ bills: [], total: 0 });
    });

    it('deve retornar lista vazia e total zero', async () => {
      const result = await service.execute(makeParams());

      expect(result.bills).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ── Paginação e filtros ──────────────────────────────────────────────────────
  describe('paginação e filtros', () => {
    it.each([
      [1, 10],
      [2, 10],
      [1, 25],
      [3, 5],
    ])('deve repassar page %i e limit %i ao repositório', async (page, limit) => {
      vi.spyOn(billsRepository, 'list').mockResolvedValue({ bills: [], total: 0 });

      await service.execute(makeParams({ page, limit }));

      expect(billsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ page, limit }));
    });

    it.each([
      BillStatus.OPEN,
      BillStatus.CLOSED,
      BillStatus.PAID,
      BillStatus.CANCELLED,
      BillStatus.CONTESTED,
    ])('deve repassar status %s ao repositório', async (status) => {
      vi.spyOn(billsRepository, 'list').mockResolvedValue({ bills: [], total: 0 });

      await service.execute(makeParams({ status }));

      expect(billsRepository.list).toHaveBeenCalledWith(expect.objectContaining({ status }));
    });

    it('deve repassar patientId ao repositório', async () => {
      vi.spyOn(billsRepository, 'list').mockResolvedValue({ bills: [], total: 0 });

      await service.execute(makeParams({ patientId: 'uuid-patient-abc' }));

      expect(billsRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ patientId: 'uuid-patient-abc' }),
      );
    });
  });
});
