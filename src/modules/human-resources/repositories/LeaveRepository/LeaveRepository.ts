import { Leave, LeaveStatus } from '@/modules/human-resources/entities/Leave';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';

import { ILeaveRepository } from './ILeaveRepository';

export class LeaveRepository implements ILeaveRepository {
  private readonly repository: Repository<Leave>;

  constructor() {
    this.repository = appDataSource.getRepository(Leave);
  }

  public async create(params: ILeaveRepository.Params): Promise<ILeaveRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findByStaffIdFilters(
    params: ILeaveRepository.FindByStaffIdFiltersParams,
  ): Promise<ILeaveRepository.Result> {
    return this.repository.findOne({
      where: {
        staffId: params.staffId,
        status: LeaveStatus.APPROVED,
        startDate: LessThanOrEqual(params.scheduledAt),
        endDate: MoreThanOrEqual(params.scheduledAt),
      },
    });
  }

  public findById(id: string): Promise<ILeaveRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async update(id: string, params: ILeaveRepository.UpdateParams): Promise<ILeaveRepository.Result> {
    await this.repository.update(id, params);

    return this.repository.findOne({ where: { id } });
  }
}
