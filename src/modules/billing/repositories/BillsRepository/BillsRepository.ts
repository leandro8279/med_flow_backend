import { Bill } from '@/modules/billing/entities/Bill';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IBillsRepository } from './IBillsRepository';

export class BillsRepository implements IBillsRepository {
  private readonly repository: Repository<Bill>;

  constructor() {
    this.repository = appDataSource.getRepository(Bill);
  }

  public async create(params: IBillsRepository.Params): Promise<IBillsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string, relations?: Record<string, any>): Promise<IBillsRepository.Result | null> {
    return this.repository.findOne({ where: { id }, relations });
  }

  public async list(params: IBillsRepository.ListParams): Promise<{ bills: IBillsRepository.Result[]; total: number }> {
    const [bills, total] = await this.repository.findAndCount({
      take: params.limit,
      order: { createdAt: 'desc' },
      relations: { insurancePlan: true },
      skip: (params.page - 1) * params.limit,
      select: { patient: { id: true, name: true } },
      where: { status: params.status, patientId: params.patientId },
    });

    return { bills, total };
  }

  public async update(id: string, params: IBillsRepository.UpdateParams): Promise<IBillsRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOneBy({ id }) as Promise<IBillsRepository.Result>;
  }

  public async increment(id: string, totalAmount: number): Promise<void> {
    await this.repository.increment({ id }, 'totalAmount', totalAmount);
  }
}
