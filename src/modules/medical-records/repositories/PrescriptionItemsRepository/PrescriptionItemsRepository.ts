import { PrescriptionItem } from '@/modules/medical-records/entities/PrescriptionItem';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IPrescriptionItemsRepository } from './IPrescriptionItemsRepository';

export class PrescriptionItemsRepository implements IPrescriptionItemsRepository {
  private readonly repository: Repository<PrescriptionItem>;

  constructor() {
    this.repository = appDataSource.getRepository(PrescriptionItem);
  }

  public async create(params: IPrescriptionItemsRepository.Params): Promise<void> {
    this.repository.save(this.repository.create(params));
  }
}
