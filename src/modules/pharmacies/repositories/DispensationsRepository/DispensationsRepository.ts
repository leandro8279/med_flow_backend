import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IDispensationsRepository } from './IDispensationsRepository';

export class DispensationsRepository implements IDispensationsRepository {
  private readonly repository: Repository<Dispensation>;

  constructor() {
    this.repository = appDataSource.getRepository(Dispensation);
  }

  public async create(params: IDispensationsRepository.Params): Promise<IDispensationsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(
    id: string,
    relations?: Record<string, unknown>,
  ): Promise<IDispensationsRepository.Result | null> {
    return this.repository.findOne({ where: { id }, relations });
  }

  public async update(id: string, params: IDispensationsRepository.UpdateParams): Promise<void> {
    await this.repository.update(id, params);
  }

  public async list(params: IDispensationsRepository.ListParams): Promise<IDispensationsRepository.ListResult> {
    const [dispensations, total] = await this.repository.findAndCount({
      take: params.limit,
      where: { isReturned: true },
      order: { returnedAt: 'desc' },
      skip: (params.page - 1) * params.limit,
    });

    return { dispensations, total };
  }

  public async listByPatientId(patientId: string): Promise<IDispensationsRepository.Result[]> {
    return this.repository.find({
      where: { patientId },
      order: { createdAt: 'desc' },
      relations: { medication: true, dispensedBy: true },
    });
  }
}
