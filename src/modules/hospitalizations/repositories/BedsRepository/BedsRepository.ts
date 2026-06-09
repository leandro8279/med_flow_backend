import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IBedsRepository } from './IBedsRepository';

export class BedsRepository implements IBedsRepository {
  private readonly repository: Repository<Bed>;

  constructor() {
    this.repository = appDataSource.getRepository(Bed);
  }

  public async create(params: IBedsRepository.Params): Promise<IBedsRepository.Result> {
    const bed = await this.repository.save(this.repository.create(params));

    return this.repository.findOne({ where: { id: bed.id }, relations: { ward: true } });
  }

  public async findById(id: string): Promise<IBedsRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async list(params: IBedsRepository.ListParams): Promise<IBedsRepository.Result[]> {
    return this.repository.find({
      relations: { ward: true },
      order: { ward: { name: 'asc' }, number: 'asc' },
      where: { isActive: true, status: params.status, type: params.type, wardId: params.wardId },
    });
  }

  public async update(id: string, params: IBedsRepository.UpdateParams): Promise<IBedsRepository.Result> {
    await this.repository.update({ id }, params);

    return this.repository.findOne({ where: { id }, relations: { ward: true } }) as Promise<IBedsRepository.Result>;
  }

  public async countAvailableICUBeds(): Promise<number> {
    return this.repository.count({
      where: { type: BedType.ICU, status: BedStatus.AVAILABLE },
    });
  }

  public async findByWartIdAndNumber(wardId: string, number: string): Promise<IBedsRepository.Result | null> {
    return this.repository.findOne({ where: { wardId, number } });
  }
}
