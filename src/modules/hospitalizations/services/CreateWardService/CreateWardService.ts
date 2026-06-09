import { IWardsRepository } from '@/modules/hospitalizations/repositories';

import { ICreateWardService } from './ICreateWardService';

export class CreateWardService implements ICreateWardService {
  constructor(private readonly wardsRepository: IWardsRepository) {}

  public async execute(params: ICreateWardService.Params): Promise<ICreateWardService.Response> {
    return this.wardsRepository.create(params);
  }
}
