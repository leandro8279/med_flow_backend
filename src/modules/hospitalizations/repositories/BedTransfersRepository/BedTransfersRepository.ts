import { BedTransfer } from '@/modules/hospitalizations/entities/BedTransfer';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IBedTransfersRepository } from './IBedTransfersRepository';

export class BedTransfersRepository implements IBedTransfersRepository {
  private readonly repository: Repository<BedTransfer>;

  constructor() {
    this.repository = appDataSource.getRepository(BedTransfer);
  }

  public async create(params: IBedTransfersRepository.Params): Promise<IBedTransfersRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }
}
