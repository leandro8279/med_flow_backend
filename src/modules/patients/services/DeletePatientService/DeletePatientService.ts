import { IPatientsRepository } from '@/modules/patients/repositories/PatientsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { IDeletePatientService } from './IDeletePatientService';

export class DeletePatientService implements IDeletePatientService {
  constructor(private readonly patientsRepository: IPatientsRepository) {}

  public async execute(params: IDeletePatientService.Params): Promise<IDeletePatientService.Response> {
    const patient = await this.patientsRepository.findById(params.id);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    return this.patientsRepository.delete(patient.id, params.userId);
  }
}
