import { BillItem } from '@/modules/billing/entities/BillItem';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IBillItemsRepository } from './IBillItemsRepository';

export class BillItemsRepository implements IBillItemsRepository {
  private readonly repository: Repository<BillItem>;

  constructor() {
    this.repository = appDataSource.getRepository(BillItem);
  }

  public async create(params: IBillItemsRepository.Params): Promise<IBillItemsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }
}
