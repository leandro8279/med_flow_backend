import { IMedicationsRepository } from '@/modules/medications/repositories';

import { IListMedicationService } from './IListMedicationService';

export class ListMedicationService implements IListMedicationService {
  constructor(private readonly medicationsRepository: IMedicationsRepository) {}

  public async execute(params: IListMedicationService.Params): Promise<IListMedicationService.Response> {
    return this.medicationsRepository.list(params);
  }
}
