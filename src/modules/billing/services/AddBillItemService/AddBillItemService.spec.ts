import { Bill, BillStatus } from '@/modules/billing/entities/Bill';
import { BillItem } from '@/modules/billing/entities/BillItem';
import {
  BillItemsRepository,
  IBillItemsRepository,
} from '@/modules/billing/repositories/BillItemsRepository';
import { BillsRepository, IBillsRepository } from '@/modules/billing/repositories/BillsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAddBillItemService } from './IAddBillItemService';
import { AddBillItemService } from './AddBillItemService';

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

function makeBillItem(overrides: Partial<BillItem> = {}): BillItem {
  return {
    id: 'uuid-item-001',
    billId: 'uuid-bill-001',
    bill: null as any,
    description: 'Consulta médica',
    tussCode: null,
    cbhpmCode: null,
    quantity: 2,
    unitPrice: 150,
    totalPrice: 300,
    isGlossed: false,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IAddBillItemService.Params> = {}): IAddBillItemService.Params => ({
  billId: 'uuid-bill-001',
  description: 'Consulta médica',
  quantity: 2,
  unitPrice: 150,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AddBillItemService', () => {
  let billsRepository: IBillsRepository;
  let billItemsRepository: IBillItemsRepository;
  let service: IAddBillItemService;

  beforeEach(() => {
    vi.restoreAllMocks();

    billsRepository = new BillsRepository();
    billItemsRepository = new BillItemsRepository();

    service = new AddBillItemService(billsRepository, billItemsRepository);
  });

  // ── Caso feliz ──────────────────────────────────────────────────────────────
  describe('quando a conta está aberta', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill());
      vi.spyOn(billItemsRepository, 'create').mockResolvedValue(makeBillItem());
      vi.spyOn(billsRepository, 'increment').mockResolvedValue(undefined);
    });

    it('deve retornar o item criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({
        id: 'uuid-item-001',
        billId: 'uuid-bill-001',
        description: 'Consulta médica',
      });
    });

    it('deve calcular totalPrice como quantity * unitPrice', async () => {
      await service.execute(makeParams({ quantity: 3, unitPrice: 100 }));

      expect(billItemsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ totalPrice: 300 }),
      );
    });

    it('deve incrementar o totalAmount da conta com o totalPrice calculado', async () => {
      await service.execute(makeParams({ quantity: 2, unitPrice: 150 }));

      expect(billsRepository.increment).toHaveBeenCalledWith('uuid-bill-001', 300);
    });

    it('deve criar o item com os params corretos incluindo billId da conta', async () => {
      await service.execute(makeParams({ description: 'Raio-X', quantity: 1, unitPrice: 200 }));

      expect(billItemsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          billId: 'uuid-bill-001',
          description: 'Raio-X',
          quantity: 1,
          unitPrice: 200,
          totalPrice: 200,
        }),
      );
    });

    it('deve repassar tussCode ao criar o item quando fornecido', async () => {
      await service.execute(makeParams({ tussCode: '10101012' }));

      expect(billItemsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ tussCode: '10101012' }),
      );
    });

    it('deve repassar cbhpmCode ao criar o item quando fornecido', async () => {
      await service.execute(makeParams({ cbhpmCode: '2.01.01.36-5' }));

      expect(billItemsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ cbhpmCode: '2.01.01.36-5' }),
      );
    });

    it('deve consultar a conta pelo billId recebido nos params', async () => {
      await service.execute(makeParams({ billId: 'uuid-bill-001' }));

      expect(billsRepository.findById).toHaveBeenCalledWith('uuid-bill-001');
    });

    it('deve chamar create e increment em paralelo (Promise.all)', async () => {
      const order: string[] = [];
      vi.spyOn(billItemsRepository, 'create').mockImplementation(async () => {
        order.push('create');
        return makeBillItem();
      });
      vi.spyOn(billsRepository, 'increment').mockImplementation(async () => {
        order.push('increment');
      });

      await service.execute(makeParams());

      expect(order).toContain('create');
      expect(order).toContain('increment');
    });
  });

  // ── Status CLOSED e CONTESTED também permitidos ──────────────────────────────
  describe('quando a conta está fechada (CLOSED) mas não paga', () => {
    it('deve adicionar item sem lançar erro', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ status: BillStatus.CLOSED }));
      vi.spyOn(billItemsRepository, 'create').mockResolvedValue(makeBillItem());
      vi.spyOn(billsRepository, 'increment').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });
  });

  describe('quando a conta está contestada (CONTESTED)', () => {
    it('deve adicionar item sem lançar erro', async () => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ status: BillStatus.CONTESTED }));
      vi.spyOn(billItemsRepository, 'create').mockResolvedValue(makeBillItem());
      vi.spyOn(billsRepository, 'increment').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).resolves.not.toThrow();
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

    it('não deve criar item quando a conta não existe', async () => {
      vi.spyOn(billItemsRepository, 'create').mockResolvedValue(makeBillItem());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(billItemsRepository.create).not.toHaveBeenCalled();
    });

    it('não deve chamar increment quando a conta não existe', async () => {
      vi.spyOn(billsRepository, 'increment').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(billsRepository.increment).not.toHaveBeenCalled();
    });
  });

  // ── Conta paga ───────────────────────────────────────────────────────────────
  describe('quando a conta está paga (PAID)', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ status: BillStatus.PAID }));
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code BILL_CLOSED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BILL_CLOSED' });
    });

    it('deve incluir "conta fechada" na mensagem de erro', async () => {
      await expect(service.execute(makeParams())).rejects.toThrow(/conta fechada/i);
    });

    it('não deve criar item em conta paga', async () => {
      vi.spyOn(billItemsRepository, 'create').mockResolvedValue(makeBillItem());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(billItemsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Conta cancelada ──────────────────────────────────────────────────────────
  describe('quando a conta está cancelada (CANCELLED)', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill({ status: BillStatus.CANCELLED }));
    });

    it('deve lançar BusinessRuleError com code BILL_CLOSED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BILL_CLOSED' });
    });

    it('não deve criar item em conta cancelada', async () => {
      vi.spyOn(billItemsRepository, 'create').mockResolvedValue(makeBillItem());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(billItemsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Cálculo de totalPrice ────────────────────────────────────────────────────
  describe('cálculo do totalPrice', () => {
    beforeEach(() => {
      vi.spyOn(billsRepository, 'findById').mockResolvedValue(makeBill());
      vi.spyOn(billItemsRepository, 'create').mockResolvedValue(makeBillItem());
      vi.spyOn(billsRepository, 'increment').mockResolvedValue(undefined);
    });

    it.each([
      [1, 100, 100],
      [2, 150, 300],
      [5, 80, 400],
      [10, 25, 250],
    ])('quantidade %i × unitPrice %i deve resultar em totalPrice %i', async (quantity, unitPrice, totalPrice) => {
      await service.execute(makeParams({ quantity, unitPrice }));

      expect(billItemsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ totalPrice }),
      );
      expect(billsRepository.increment).toHaveBeenCalledWith('uuid-bill-001', totalPrice);
    });
  });
});
