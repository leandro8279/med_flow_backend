import { IPatientsRepository } from '@/modules/patients/repositories/PatientsRepository';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { IGetPatientByIdService } from './IGetPatientByIdService';

export class GetPatientByIdService implements IGetPatientByIdService {
  constructor(private readonly patientsRepository: IPatientsRepository) {}

  public async execute(params: IGetPatientByIdService.Params): Promise<IGetPatientByIdService.Response> {
    const patient = await this.patientsRepository.findById(params.id);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    if (params.role === 'PATIENT' && params.userId !== patient.userId) {
      throw new ForbiddenError('Você não tem permissão para acessar este paciente');
    }

    return patient;
  }
}
