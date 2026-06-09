import { Schedule } from '@/modules/human-resources/entities/Schedule';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { ISchedulesRepository } from './ISchedulesRepository';

export class SchedulesRepository implements ISchedulesRepository {
  private readonly repository: Repository<Schedule>;

  constructor() {
    this.repository = appDataSource.getRepository(Schedule);
  }

  public async create(params: ISchedulesRepository.Params): Promise<ISchedulesRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<ISchedulesRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async findByStaffId(id: string, date: Date): Promise<ISchedulesRepository.Result | null> {
    return this.repository.findOne({ where: { id, date }, order: { createdAt: 'desc' } });
  }

  public async list(params: ISchedulesRepository.ListParams): Promise<ISchedulesRepository.Result[]> {
    return this.repository.find({
      order: { date: 'asc' },
      where: { staffId: params.staffId, date: params.date },
      select: { staff: { user: { id: true, name: true, role: true } } },
    });
  }
}
