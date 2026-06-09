import { IChronicConditionsRepository, IPatientsRepository } from '@/modules/patients/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IAddChronicConditionPatientService } from './IAddChronicConditionPatientService';

export class AddChronicConditionPatientService implements IAddChronicConditionPatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly chronicConditionsRepository: IChronicConditionsRepository,
  ) {}

  public async execute(
    params: IAddChronicConditionPatientService.Params,
  ): Promise<IAddChronicConditionPatientService.Response> {
    const patient = await this.patientsRepository.findById(params.patientId);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    return this.chronicConditionsRepository.create({ ...params, patientId: patient.id });
  }
}
