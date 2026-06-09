import { BillStatus } from '@/modules/billing/entities/Bill';
import { IBillItemsRepository, IBillsRepository } from '@/modules/billing/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { IAddBillItemService } from './IAddBillItemService';

export class AddBillItemService implements IAddBillItemService {
  constructor(
    private readonly billsRepository: IBillsRepository,
    private readonly billItemsRepository: IBillItemsRepository,
  ) {}

  public async execute(params: IAddBillItemService.Params): Promise<IAddBillItemService.Response> {
    const bill = await this.billsRepository.findById(params.billId);

    if (!bill) {
      throw new NotFoundError('BILL_NOT_FOUND', 'Conta/Fatura não encontrado');
    }

    if (bill.status === BillStatus.PAID || bill.status === BillStatus.CANCELLED) {
      throw new BusinessRuleError('BILL_CLOSED', 'Não é possível adicionar itens a uma conta fechada');
    }

    const totalPrice = params.quantity * params.unitPrice;

    const [item] = await Promise.all([
      this.billItemsRepository.create({ ...params, billId: bill.id, totalPrice }),
      this.billsRepository.increment(bill.id, totalPrice),
    ]);

    return item;
  }
}
