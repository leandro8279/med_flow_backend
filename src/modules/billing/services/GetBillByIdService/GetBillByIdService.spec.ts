import { Bill, BillStatus } from '@/modules/billing/entities/Bill';
import { BillsRepository, IBillsRepository } from '@/modules/billing/repositories/BillsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetBillByIdService } from './IGetBillByIdService';
import { GetBillByIdService } from './GetBillByIdService';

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

const makeParams = (overrides: Partial<IGetBillByIdService.Params> = {}): IGetBillByIdService.Params => ({
  billId: 'uuid-bill-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetBillByIdService', () => {
  let billsRepository: IBillsRepository;
  let service: IGetBillByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();

    billsRepository = new BillsRepository();

    service = new GetBillByIdService(billsRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando a conta existe', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill());
    });

    it('deve retornar a conta encontrada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-bill-001', patientId: 'uuid-patient-001' });
    });

    it('deve consultar a conta pelo billId recebido nos params', async () => {
      await service.execute(makeParams({ billId: 'uuid-bill-001' }));

      expect(billsRepository.findById).toHaveBeenCalledWith('uuid-bill-001', expect.any(Object));
    });

    it('deve buscar a conta com as relações items, glosas, patient e insurancePlan', async () => {
      await service.execute(makeParams());

      expect(billsRepository.findById).toHaveBeenCalledWith(
        'uuid-bill-001',
        expect.objectContaining({
          items: true,
          glosas: true,
          patient: true,
          insurancePlan: true,
        }),
      );
    });

    it('deve chamar findById exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(billsRepository.findById).toHaveBeenCalledTimes(1);
    });

    it('deve retornar a conta com os dados corretos de status e totalAmount', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(
        makeBill({ status: BillStatus.CLOSED, totalAmount: 2500 }),
      );

      const result = await service.execute(makeParams());

      expect(result.status).toBe(BillStatus.CLOSED);
      expect(result.totalAmount).toBe(2500);
    });
  });

  // ── Conta não encontrada ─────────────────────────────────────────────────────
  describe('quando a conta não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  // ── Uso do billId correto ────────────────────────────────────────────────────
  describe('uso do billId nos params', () => {
    it('deve passar o billId recebido diretamente ao repositório', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ id: 'uuid-bill-xyz' }));

      await service.execute(makeParams({ billId: 'uuid-bill-xyz' }));

      expect(billsRepository.findById).toHaveBeenCalledWith('uuid-bill-xyz', expect.any(Object));
    });
  });
});
