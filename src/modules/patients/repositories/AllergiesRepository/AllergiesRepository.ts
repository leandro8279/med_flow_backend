import { Allergy } from '@/modules/patients/entities/Allergy';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IAllergiesRepository } from './IAllergiesRepository';

export class AllergiesRepository implements IAllergiesRepository {
  private readonly repository: Repository<Allergy>;

  constructor() {
    this.repository = appDataSource.getRepository(Allergy);
  }

  public async create(params: IAllergiesRepository.Params): Promise<IAllergiesRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IAllergiesRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async list(
    params: IAllergiesRepository.ListParams,
  ): Promise<{ items: IAllergiesRepository.Result[]; total: number }> {
    const [items, total] = await this.repository.findAndCount({
      order: { createdAt: 'desc' },
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    });

    return { items, total };
  }

  public async update(id: string, params: IAllergiesRepository.UpdateParams): Promise<IAllergiesRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IAllergiesRepository.Result>;
  }

  public async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
