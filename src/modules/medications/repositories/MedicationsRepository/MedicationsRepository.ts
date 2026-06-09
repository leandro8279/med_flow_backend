import { Medication } from '@/modules/medications/entities/Medication';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { ILike, Repository } from 'typeorm';

import { IMedicationsRepository } from './IMedicationsRepository';

export class MedicationsRepository implements IMedicationsRepository {
  private readonly repository: Repository<Medication>;

  constructor() {
    this.repository = appDataSource.getRepository(Medication);
  }

  public async create(params: IMedicationsRepository.CreateParams): Promise<IMedicationsRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IMedicationsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async list(
    params: IMedicationsRepository.ListParams,
  ): Promise<{ medications: IMedicationsRepository.Result[]; total: number }> {
    const [medications, total] = await this.repository.findAndCount({
      where: {
        isActive: true,
        isControlled: params.isControlled,
        name: params.search ? ILike(params.search) : undefined,
      },
      take: params.limit,
      order: { name: 'desc' },
      skip: (params.page - 1) * params.limit,
    });

    return { medications, total };
  }

  public async listLowStock(): Promise<IMedicationsRepository.Result[]> {
    return this.repository
      .createQueryBuilder('medications')
      .where('medications.isActive = :isActive', { isActive: true })
      .andWhere('medications.currentStock <= medications.minStock')
      .getMany();
  }

  public async increment(id: string, quantity: number): Promise<void> {
    await this.repository.increment({ id }, 'currentStock', quantity);
  }

  public async decrement(id: string, quantity: number): Promise<void> {
    await this.repository.decrement({ id }, 'currentStock', quantity);
  }

  public async findByIdWithAvailableBatches(id: string): Promise<IMedicationsRepository.Result | null> {
    return this.repository
      .createQueryBuilder('medications')
      .leftJoinAndSelect('medications.batches', 'batch', 'batch.remainingQuantity > 0')
      .leftJoinAndSelect('batch.supplier', 'supplier')
      .where('medications.id = :id', { id })
      .orderBy('batch.expirationDate', 'ASC')
      .getOne();
  }

  public async update(id: string, params: IMedicationsRepository.UpdateParams): Promise<IMedicationsRepository.Result> {
    await this.repository.update(id, params);

    return this.repository.findOneBy({ id });
  }
}
