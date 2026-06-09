import { Bill, BillStatus } from '@/modules/billing/entities/Bill';
import { BillsRepository, IBillsRepository } from '@/modules/billing/repositories/BillsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IApplyDiscountService } from './IApplyDiscountService';
import { ApplyDiscountService } from './ApplyDiscountService';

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

const makeParams = (overrides: Partial<IApplyDiscountService.Params> = {}): IApplyDiscountService.Params => ({
  billId: 'uuid-bill-001',
  userId: 'uuid-user-001',
  discountAmount: 100,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ApplyDiscountService', () => {
  let billsRepository: IBillsRepository;
  let service: IApplyDiscountService;

  beforeEach(() => {
    vi.restoreAllMocks();

    billsRepository = new BillsRepository();

    service = new ApplyDiscountService(billsRepository);

    process.env['MAX_DISCOUNT_PERCENT'] = '20';
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando o desconto está dentro do limite e a conta está aberta', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ totalAmount: 1000 }));
      vi.spyOn(billsRepository, 'update').mockResolvedValue(
        makeBill({ discountAmount: 100, discountApprovedBy: 'uuid-user-001' }),
      );
    });

    it('deve retornar a conta atualizada com o desconto aplicado', async () => {
      const result = await service.execute(makeParams({ discountAmount: 100 }));

      expect(result).toMatchObject({ discountAmount: 100, discountApprovedBy: 'uuid-user-001' });
    });

    it('deve chamar update com discountAmount e discountApprovedBy corretos', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001', discountAmount: 150 }));

      expect(billsRepository.update).toHaveBeenCalledWith(
        'uuid-bill-001',
        expect.objectContaining({
          discountAmount: 150,
          discountApprovedBy: 'uuid-user-001',
        }),
      );
    });

    it('deve consultar a conta pelo billId recebido', async () => {
      await service.execute(makeParams({ billId: 'uuid-bill-001' }));

      expect(billsRepository.findById).toHaveBeenCalledWith('uuid-bill-001');
    });

    it('deve aceitar desconto exatamente no limite máximo (20% de 1000 = 200)', async () => {
      await expect(service.execute(makeParams({ discountAmount: 200 }))).resolves.not.toThrow();
    });

    it('deve aceitar desconto de zero', async () => {
      await expect(service.execute(makeParams({ discountAmount: 0 }))).resolves.not.toThrow();
    });
  });

  // ── Limite de desconto ───────────────────────────────────────────────────────
  describe('validação do limite de desconto', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ totalAmount: 1000 }));
      vi.spyOn(billsRepository, 'update').mockResolvedValue(makeBill());
    });

    it('deve lançar BusinessRuleError quando desconto excede o limite', async () => {
      await expect(service.execute(makeParams({ discountAmount: 201 }))).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code DISCOUNT_LIMIT_EXCEEDED', async () => {
      await expect(service.execute(makeParams({ discountAmount: 201 }))).rejects.toMatchObject({
        code: 'DISCOUNT_LIMIT_EXCEEDED',
      });
    });

    it('deve incluir o valor máximo permitido na mensagem de erro', async () => {
      await expect(service.execute(makeParams({ discountAmount: 300 }))).rejects.toThrow('200.00');
    });

    it('não deve chamar update quando desconto excede o limite', async () => {
      await expect(service.execute(makeParams({ discountAmount: 999 }))).rejects.toThrowError(BusinessRuleError);

      expect(billsRepository.update).not.toHaveBeenCalled();
    });

    it('deve respeitar MAX_DISCOUNT_PERCENT = 10 quando configurado', async () => {
      process.env['MAX_DISCOUNT_PERCENT'] = '10';

      await expect(service.execute(makeParams({ discountAmount: 101 }))).rejects.toMatchObject({
        code: 'DISCOUNT_LIMIT_EXCEEDED',
      });
    });

    it('deve aceitar desconto dentro do limite com MAX_DISCOUNT_PERCENT = 10', async () => {
      process.env['MAX_DISCOUNT_PERCENT'] = '10';

      await expect(service.execute(makeParams({ discountAmount: 100 }))).resolves.not.toThrow();
    });

    it('deve usar 20% como padrão quando MAX_DISCOUNT_PERCENT não está definido', async () => {
      delete process.env['MAX_DISCOUNT_PERCENT'];

      await expect(service.execute(makeParams({ discountAmount: 201 }))).rejects.toMatchObject({
        code: 'DISCOUNT_LIMIT_EXCEEDED',
      });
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

  // ── Conta não aberta ─────────────────────────────────────────────────────────
  describe.each([
    [BillStatus.CLOSED, 'CLOSED'],
    [BillStatus.PAID, 'PAID'],
    [BillStatus.CANCELLED, 'CANCELLED'],
    [BillStatus.CONTESTED, 'CONTESTED'],
  ])('quando a conta está com status %s', (status) => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ status }));
    });

    it('deve lançar BusinessRuleError BILL_NOT_OPEN', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BILL_NOT_OPEN' });
    });

    it('não deve chamar update quando a conta não está aberta', async () => {
      vi.spyOn(billsRepository, 'update').mockResolvedValue(makeBill());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(billsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Ordem das validações ─────────────────────────────────────────────────────
  describe('ordem das validações', () => {
    it('deve verificar existência da conta antes de verificar o status', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(null);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve verificar status antes de validar o limite de desconto', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(
        makeBill({ status: BillStatus.PAID, totalAmount: 1000 }),
      );

      await expect(service.execute(makeParams({ discountAmount: 1 }))).rejects.toMatchObject({
        code: 'BILL_NOT_OPEN',
      });
    });
  });
});
