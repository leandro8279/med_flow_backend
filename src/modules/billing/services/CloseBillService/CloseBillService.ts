import { BillStatus } from '@/modules/billing/entities/Bill';
import { IBillsRepository } from '@/modules/billing/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { ICloseBillService } from './ICloseBillService';

export class CloseBillService implements ICloseBillService {
  constructor(private readonly billsRepository: IBillsRepository) {}

  public async execute(params: ICloseBillService.Params): Promise<ICloseBillService.Response> {
    const bill = await this.billsRepository.findById(params.billId);

    if (!bill) {
      throw new NotFoundError('BILL_NOT_FOUND', 'Conta/Fatura não encontrado');
    }

    if (bill.status !== BillStatus.OPEN) {
      throw new BusinessRuleError('BILL_NOT_OPEN', 'Conta já encerrada');
    }

    return this.billsRepository.update(bill.id, { status: BillStatus.CLOSED, closedAt: new Date() });
  }
}
