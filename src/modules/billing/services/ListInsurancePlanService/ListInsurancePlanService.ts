import { IInsurancePlansRepository } from '@/modules/billing/repositories';

import { IListInsurancePlanService } from './IListInsurancePlanService';

export class ListInsurancePlanService implements IListInsurancePlanService {
  constructor(private readonly insurancePlansRepository: IInsurancePlansRepository) {}

  public async execute(): Promise<IListInsurancePlanService.Response> {
    return this.insurancePlansRepository.list();
  }
}
