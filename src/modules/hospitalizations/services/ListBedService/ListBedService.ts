import { IBedsRepository } from '@/modules/hospitalizations/repositories';

import { IListBedService } from './IListBedService';

export class ListBedService implements IListBedService {
  constructor(private readonly bedsRepository: IBedsRepository) {}

  public async execute(params: IListBedService.Params): Promise<IListBedService.Response> {
    return this.bedsRepository.list(params);
  }
}
