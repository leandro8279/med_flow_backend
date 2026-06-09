import { InsurancePlan } from '@/modules/billing/entities/InsurancePlan';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { Repository } from 'typeorm';

import { IInsurancePlansRepository } from './IInsurancePlansRepository';

export class InsurancePlansRepository implements IInsurancePlansRepository {
  private readonly repository: Repository<InsurancePlan>;

  constructor() {
    this.repository = appDataSource.getRepository(InsurancePlan);
  }

  public async list(): Promise<IInsurancePlansRepository.Result[]> {
    return this.repository.find({
      order: { name: 'asc' },
      where: { isActive: true },
      relations: { coverages: true },
    });
  }
}
