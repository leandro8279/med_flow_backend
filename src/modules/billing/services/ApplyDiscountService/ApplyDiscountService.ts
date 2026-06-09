import { BillStatus } from '@/modules/billing/entities/Bill';
import { IBillsRepository } from '@/modules/billing/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { IApplyDiscountService } from './IApplyDiscountService';

export class ApplyDiscountService implements IApplyDiscountService {
  constructor(private readonly billsRepository: IBillsRepository) {}

  public async execute(params: IApplyDiscountService.Params): Promise<IApplyDiscountService.Response> {
    const bill = await this.billsRepository.findById(params.billId);

    if (!bill) {
      throw new NotFoundError('BILL_NOT_FOUND', 'Conta/Fatura não encontrado');
    }

    if (bill.status !== BillStatus.OPEN) {
      throw new BusinessRuleError('BILL_NOT_OPEN', 'Desconto só pode ser aplicado em contas abertas');
    }

    const maxDiscount = parseFloat(process.env['MAX_DISCOUNT_PERCENT'] ?? '20') / 100;
    const maxAmount = Number(bill.totalAmount) * maxDiscount;
    if (params.discountAmount > maxAmount) {
      throw new BusinessRuleError('DISCOUNT_LIMIT_EXCEEDED', `Desconto máximo permitido: R$ ${maxAmount.toFixed(2)}`);
    }

    return this.billsRepository.update(bill.id, {
      discountApprovedBy: params.userId,
      discountAmount: params.discountAmount,
    });
  }
}
