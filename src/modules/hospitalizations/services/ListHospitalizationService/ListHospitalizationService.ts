import { IHospitalizationsRepository } from '@/modules/hospitalizations/repositories';

import { IListHospitalizationService } from './IListHospitalizationService';

export class ListHospitalizationService implements IListHospitalizationService {
  constructor(private readonly hospitalizationsRepository: IHospitalizationsRepository) {}

  public async execute(params: IListHospitalizationService.Params): Promise<IListHospitalizationService.Response> {
    return this.hospitalizationsRepository.list(params);
  }
}
