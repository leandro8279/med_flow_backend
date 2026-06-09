import { IMedicationsRepository } from '@/modules/medications/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IGetMedicationByIdService } from './IGetMedicationByIdService';

export class GetMedicationByIdService implements IGetMedicationByIdService {
  constructor(private readonly medicationsRepository: IMedicationsRepository) {}

  public async execute(params: IGetMedicationByIdService.Params): Promise<IGetMedicationByIdService.Response> {
    const medication = await this.medicationsRepository.findByIdWithAvailableBatches(params.medicationId);

    if (!medication) {
      throw new NotFoundError('MEDICATION_NOT_FOUND', 'Medicamento não encontrado');
    }

    return medication;
  }
}
