import { IMedicationsRepository } from '@/modules/medications/repositories';

import { ICreateMedicationService } from './ICreateMedicationService';

export class CreateMedicationService implements ICreateMedicationService {
  constructor(private readonly medicationsRepository: IMedicationsRepository) {}

  public async execute(params: ICreateMedicationService.Params): Promise<ICreateMedicationService.Response> {
    return this.medicationsRepository.create(params);
  }
}
