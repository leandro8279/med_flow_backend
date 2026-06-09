import { IPatientsRepository } from '@/modules/patients/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IReactivatePatientService } from './IReactivatePatientService';

export class ReactivatePatientService implements IReactivatePatientService {
  constructor(private readonly patientsRepository: IPatientsRepository) {}

  public async execute(params: IReactivatePatientService.Params): Promise<IReactivatePatientService.Response> {
    const patient = await this.patientsRepository.findById(params.id);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    return this.patientsRepository.update(patient.id, { isActive: true, deletedAt: null, deletedBy: null });
  }
}
