import { IAllergiesRepository, IPatientsRepository } from '@/modules/patients/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IAddAllergyPatientService } from './IAddAllergyPatientService';

export class AddAllergyPatientService implements IAddAllergyPatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly allergiesRepository: IAllergiesRepository,
  ) {}

  public async execute(params: IAddAllergyPatientService.Params): Promise<IAddAllergyPatientService.Response> {
    const patient = await this.patientsRepository.findById(params.patientId);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    return this.allergiesRepository.create({ ...params, patientId: patient.id });
  }
}
