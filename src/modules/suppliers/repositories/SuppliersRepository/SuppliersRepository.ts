import { Supplier } from '@/modules/suppliers/entities/Supplier';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { ILike, Repository } from 'typeorm';

import { ISuppliersRepository } from './ISuppliersRepository';

export class SuppliersRepository implements ISuppliersRepository {
  private readonly repository: Repository<Supplier>;

  constructor() {
    this.repository = appDataSource.getRepository(Supplier);
  }

  public async create(params: ISuppliersRepository.Params): Promise<ISuppliersRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string, relations?: Record<string, unknown>): Promise<ISuppliersRepository.Result | null> {
    return this.repository.findOne({ where: { id }, relations });
  }

  public async list(params: ISuppliersRepository.ListParams): Promise<ISuppliersRepository.ListResult> {
    const [suppliers, total] = await this.repository.findAndCount({
      take: params.limit,
      order: { name: 'desc' },
      skip: (params.page - 1) * params.limit,
      where: { isActive: true, name: params.search ? ILike(params.search) : undefined },
    });

    return { suppliers, total };
  }

  public async update(id: string, params: ISuppliersRepository.UpdateParams): Promise<ISuppliersRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<ISuppliersRepository.Result>;
  }

  public async findByCNPJ(cnpj: string): Promise<ISuppliersRepository.Result | null> {
    return this.repository.findOne({ where: { cnpj } });
  }

  public async delete(id: string): Promise<void> {
    await this.repository.update(id, { isActive: false });
  }
}
