import { IBillsRepository } from '@/modules/billing/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IGetBillByIdService } from './IGetBillByIdService';

export class GetBillByIdService implements IGetBillByIdService {
  constructor(private readonly billsRepository: IBillsRepository) {}

  public async execute(params: IGetBillByIdService.Params): Promise<IGetBillByIdService.Response> {
    const bill = await this.billsRepository.findById(params.billId, {
      items: true,
      glosas: true,
      patient: true,
      insurancePlan: true,
    });

    if (!bill) {
      throw new NotFoundError('BILL_NOT_FOUND', 'Conta/Fatura não encontrado');
    }

    return bill;
  }
}
