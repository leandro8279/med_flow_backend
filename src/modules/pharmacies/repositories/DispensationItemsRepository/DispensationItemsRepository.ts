import { DispensationItem } from '@/modules/pharmacies/entities/DispensationItem';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IDispensationItemsRepository } from './IDispensationItemsRepository';

export class DispensationItemsRepository implements IDispensationItemsRepository {
  private readonly repository: Repository<DispensationItem>;

  constructor() {
    this.repository = appDataSource.getRepository(DispensationItem);
  }

  public async create(params: IDispensationItemsRepository.Params): Promise<IDispensationItemsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }
}
