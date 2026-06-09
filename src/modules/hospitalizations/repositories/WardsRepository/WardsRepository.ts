import { Ward } from '@/modules/hospitalizations/entities/Ward';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IWardsRepository } from './IWardsRepository';

export class WardsRepository implements IWardsRepository {
  private readonly repository: Repository<Ward>;

  constructor() {
    this.repository = appDataSource.getRepository(Ward);
  }

  public async create(params: IWardsRepository.Params): Promise<IWardsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IWardsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async list(): Promise<IWardsRepository.Result[]> {
    return this.repository.find({
      order: { name: 'asc', beds: { number: 'asc' } },
      where: { isActive: true, beds: { isActive: true } },
    });
  }

  public async update(id: string, params: IWardsRepository.UpdateParams): Promise<IWardsRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IWardsRepository.Result>;
  }

  public async delete(id: string): Promise<void> {}
}
