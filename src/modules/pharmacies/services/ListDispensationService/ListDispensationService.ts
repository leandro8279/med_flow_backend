import { IDispensationsRepository } from '@/modules/pharmacies/repositories';

import { IListDispensationService } from './IListDispensationService';

export class ListDispensationService implements IListDispensationService {
  constructor(private readonly dispensationsRepository: IDispensationsRepository) {}

  public async execute(params: IListDispensationService.Params): Promise<IListDispensationService.Response> {
    return this.dispensationsRepository.list(params);
  }
}
