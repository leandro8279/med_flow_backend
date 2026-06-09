import { WaitListEntry, WaitListStatus } from '@/modules/appointments/entities/WaitListEntry';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IWaitListEntriesRepository } from './IWaitListEntriesRepository';

export class WaitListEntriesRepository implements IWaitListEntriesRepository {
  private readonly repository: Repository<WaitListEntry>;

  constructor() {
    this.repository = appDataSource.getRepository(WaitListEntry);
  }

  public async create(params: IWaitListEntriesRepository.Params): Promise<IWaitListEntriesRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IWaitListEntriesRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async listByDoctorId(doctorId: string): Promise<IWaitListEntriesRepository.Result[]> {
    return this.repository.find({
      order: { createdAt: 'asc' },
      where: { doctorId, status: WaitListStatus.WAITING },
      select: { patient: { id: true, name: true, phone: true } },
    });
  }
}
