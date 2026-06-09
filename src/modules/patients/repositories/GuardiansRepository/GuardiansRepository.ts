import { Guardian } from '@/modules/patients/entities/Guardian';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IGuardiansRepository } from './IGuardiansRepository';

export class GuardiansRepository implements IGuardiansRepository {
  private readonly repository: Repository<Guardian>;

  constructor() {
    this.repository = appDataSource.getRepository(Guardian);
  }

  public async create(params: IGuardiansRepository.CreateParams): Promise<IGuardiansRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }
}
