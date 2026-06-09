import { IBillsRepository } from '@/modules/billing/repositories';

import { IListBillService } from './IListBillService';

export class ListBillService implements IListBillService {
  constructor(private readonly billsRepository: IBillsRepository) {}

  public async execute(params: IListBillService.Params): Promise<IListBillService.Response> {
    return this.billsRepository.list(params);
  }
}
