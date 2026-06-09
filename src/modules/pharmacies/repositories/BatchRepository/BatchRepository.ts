import { Batch } from '@/modules/pharmacies/entities/Batch';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { LessThanOrEqual, MoreThan, Repository } from 'typeorm';

import { IBatchRepository } from './IBatchRepository';

export class BatchRepository implements IBatchRepository {
  private readonly repository: Repository<Batch>;

  constructor() {
    this.repository = appDataSource.getRepository(Batch);
  }

  public async create(params: IBatchRepository.CreateParams): Promise<IBatchRepository.Result> {
    const batch = await this.repository.save(this.repository.create(params));

    return this.repository.findOne({ where: { id: batch.id }, relations: { supplier: true } });
  }

  public async listExpiringUntil(date: Date): Promise<IBatchRepository.Result[]> {
    return this.repository.find({
      relations: { medication: true },
      where: { isBlocked: false, remainingQuantity: MoreThan(0), expirationDate: LessThanOrEqual(date) },
    });
  }

  public async listBlocked(): Promise<IBatchRepository.Result[]> {
    return this.repository.find({ where: { isBlocked: true }, relations: { medication: true } });
  }

  public async findById(id: string): Promise<IBatchRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async increment(id: string, quantity: number): Promise<void> {
    await this.repository.increment({ id }, 'remainingQuantity', quantity);
  }

  public async decrement(id: string, quantity: number): Promise<void> {
    await this.repository.decrement({ id }, 'remainingQuantity', quantity);
  }

  public async listExpiringBatches(date: Date): Promise<IBatchRepository.Result[]> {
    return this.repository.find({
      where: { expirationDate: LessThanOrEqual(date), isBlocked: false, remainingQuantity: MoreThan(0) },
      relations: { medication: true, supplier: true },
      order: { expirationDate: 'ASC' },
    });
  }

  public async listBlockedBatches(): Promise<IBatchRepository.Result[]> {
    return this.repository.find({
      where: { isBlocked: true, remainingQuantity: MoreThan(0) },
      relations: { medication: true },
    });
  }

  public async update(id: string, params: IBatchRepository.UpdateParams): Promise<IBatchRepository.Result> {
    await this.repository.update(id, params);

    return this.repository.findOneBy({ id });
  }
}
