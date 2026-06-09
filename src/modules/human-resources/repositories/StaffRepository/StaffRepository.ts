import { Staff } from '@/modules/human-resources/entities/Staff';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { IsNull, Repository } from 'typeorm';

import { IStaffRepository } from './IStaffRepository';

export class StaffRepository implements IStaffRepository {
  private readonly repository: Repository<Staff>;

  constructor() {
    this.repository = appDataSource.getRepository(Staff);
  }

  public async create(params: IStaffRepository.Params): Promise<IStaffRepository.Result> {
    return this.repository.save(this.repository.create(params));
  }

  public async findById(id: string): Promise<IStaffRepository.Result | null> {
    return this.repository.findOne({ where: { id } });
  }

  public async findByUserId(userId: string): Promise<IStaffRepository.Result | null> {
    return this.repository.findOne({ where: { userId } });
  }

  public async list(): Promise<IStaffRepository.Result[]> {
    return this.repository
      .createQueryBuilder('staff')
      .leftJoinAndSelect('staff.user', 'user')
      .where('staff.terminatedAt IS NULL')
      .orderBy('user.name', 'ASC')
      .select([
        'staff',
        'user.id',
        'user.name',
        'user.email',
        'user.role',
        'user.crm',
        'user.coren',
        'user.crmExpiresAt',
      ])
      .getMany();
  }
}
