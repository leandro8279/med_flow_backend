import { IAllergiesRepository, IPatientsRepository } from '@/modules/patients/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IRemoveAllergyPatientService } from './IRemoveAllergyPatientService';

export class RemoveAllergyPatientService implements IRemoveAllergyPatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly allergiesRepository: IAllergiesRepository,
  ) {}

  public async execute(params: IRemoveAllergyPatientService.Params): Promise<IRemoveAllergyPatientService.Response> {
    const patient = await this.patientsRepository.findById(params.patientId);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    const allergy = await this.allergiesRepository.findById(params.allergyId);

    if (!allergy) {
      throw new NotFoundError('ALLERGY_NOT_FOUND', 'Alergia não encontrado');
    }

    return this.allergiesRepository.delete(allergy.id);
  }
}
