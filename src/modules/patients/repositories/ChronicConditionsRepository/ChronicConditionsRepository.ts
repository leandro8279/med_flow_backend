import { ChronicCondition } from '@/modules/patients/entities/ChronicCondition';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IChronicConditionsRepository } from './IChronicConditionsRepository';

export class ChronicConditionsRepository implements IChronicConditionsRepository {
  private readonly repository: Repository<ChronicCondition>;

  constructor() {
    this.repository = appDataSource.getRepository(ChronicCondition);
  }

  public async create(params: IChronicConditionsRepository.Params): Promise<IChronicConditionsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IChronicConditionsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }
}
