import { Bill, BillStatus } from '@/modules/billing/entities/Bill';
import { BillsRepository, IBillsRepository } from '@/modules/billing/repositories/BillsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICloseBillService } from './ICloseBillService';
import { CloseBillService } from './CloseBillService';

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

const makeParams = (overrides: Partial<ICloseBillService.Params> = {}): ICloseBillService.Params => ({
  billId: 'uuid-bill-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CloseBillService', () => {
  let billsRepository: IBillsRepository;
  let service: ICloseBillService;

  beforeEach(() => {
    vi.restoreAllMocks();

    billsRepository = new BillsRepository();

    service = new CloseBillService(billsRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando a conta está aberta', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill());
      vi.spyOn(billsRepository, 'update').mockResolvedValue(
        makeBill({ status: BillStatus.CLOSED, closedAt: new Date() }),
      );
    });

    it('deve retornar a conta com status CLOSED', async () => {
      const result = await service.execute(makeParams());

      expect(result.status).toBe(BillStatus.CLOSED);
    });

    it('deve retornar a conta com closedAt preenchido', async () => {
      const result = await service.execute(makeParams());

      expect(result.closedAt).not.toBeNull();
    });

    it('deve chamar update com status CLOSED', async () => {
      await service.execute(makeParams());

      expect(billsRepository.update).toHaveBeenCalledWith(
        'uuid-bill-001',
        expect.objectContaining({ status: BillStatus.CLOSED }),
      );
    });

    it('deve chamar update com closedAt como uma instância de Date', async () => {
      await service.execute(makeParams());

      expect(billsRepository.update).toHaveBeenCalledWith(
        'uuid-bill-001',
        expect.objectContaining({ closedAt: expect.any(Date) }),
      );
    });

    it('deve consultar a conta pelo billId recebido', async () => {
      await service.execute(makeParams({ billId: 'uuid-bill-001' }));

      expect(billsRepository.findById).toHaveBeenCalledWith('uuid-bill-001');
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(billsRepository.update).toHaveBeenCalledTimes(1);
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

    it('não deve chamar update quando a conta não existe', async () => {
      vi.spyOn(billsRepository, 'update').mockResolvedValue(makeBill());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(billsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Conta já encerrada ou em outro status ────────────────────────────────────
  describe.each([
    [BillStatus.CLOSED, 'CLOSED'],
    [BillStatus.PAID, 'PAID'],
    [BillStatus.CANCELLED, 'CANCELLED'],
    [BillStatus.CONTESTED, 'CONTESTED'],
  ])('quando a conta está com status %s', (status) => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ status }));
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code BILL_NOT_OPEN', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BILL_NOT_OPEN' });
    });

    it('deve incluir "Conta já encerrada" na mensagem de erro', async () => {
      await expect(service.execute(makeParams())).rejects.toThrow('Conta já encerrada');
    });

    it('não deve chamar update quando a conta não está aberta', async () => {
      vi.spyOn(billsRepository, 'update').mockResolvedValue(makeBill());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(billsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Ordem das validações ─────────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve verificar existência antes de verificar o status', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve usar o id da conta retornada pelo repositório ao chamar update', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ id: 'uuid-bill-real' }));
      vi.spyOn(billsRepository, 'update').mockResolvedValue(makeBill({ id: 'uuid-bill-real', status: BillStatus.CLOSED }));

      await service.execute(makeParams({ billId: 'uuid-bill-real' }));

      expect(billsRepository.update).toHaveBeenCalledWith('uuid-bill-real', expect.anything());
    });
  });
});
