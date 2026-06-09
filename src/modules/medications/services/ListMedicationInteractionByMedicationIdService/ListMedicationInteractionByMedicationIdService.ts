import { IMedicationInteractionsRepository } from '@/modules/medications/repositories';

import { IListMedicationInteractionByMedicationIdService } from './IListMedicationInteractionByMedicationIdService';

export class ListMedicationInteractionByMedicationIdService implements IListMedicationInteractionByMedicationIdService {
  constructor(private readonly medicationInteractionsRepository: IMedicationInteractionsRepository) {}

  public async execute(
    params: IListMedicationInteractionByMedicationIdService.Params,
  ): Promise<IListMedicationInteractionByMedicationIdService.Response> {
    return this.medicationInteractionsRepository.listByMedicationId(params.medicationId);
  }
}
