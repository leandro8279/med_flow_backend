import { IMedicationsRepository } from '@/modules/medications/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IUpdateMedicationService } from './IUpdateMedicationService';

export class UpdateMedicationService implements IUpdateMedicationService {
  constructor(private readonly medicationsRepository: IMedicationsRepository) {}

  public async execute(params: IUpdateMedicationService.Params): Promise<IUpdateMedicationService.Response> {
    const medication = await this.medicationsRepository.findById(params.id);

    if (!medication) {
      throw new NotFoundError('MEDICATION_NOT_FOUND', 'Medicamento não encontrado');
    }

    return this.medicationsRepository.update(medication.id, params);
  }
}
