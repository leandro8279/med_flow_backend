import { Glosa } from '@/modules/billing/entities/Glosa';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IGlosaRepository } from './IGlosaRepository';

export class GlosaRepository implements IGlosaRepository {
  private readonly repository: Repository<Glosa>;

  constructor() {
    this.repository = appDataSource.getRepository(Glosa);
  }

  public async create(params: IGlosaRepository.CreateParams): Promise<IGlosaRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }
}
