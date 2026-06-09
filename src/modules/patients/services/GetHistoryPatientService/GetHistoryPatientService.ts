import { IPatientHistoryRepository, IPatientsRepository } from '@/modules/patients/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IGetHistoryPatientService } from './IGetHistoryPatientService';

export class GetHistoryPatientService implements IGetHistoryPatientService {
  constructor(
    private readonly patientsRepository: IPatientsRepository,
    private readonly patientHistoryRepository: IPatientHistoryRepository,
  ) {}

  public async execute(params: IGetHistoryPatientService.Params): Promise<IGetHistoryPatientService.Response> {
    const patient = await this.patientsRepository.findById(params.id);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    return this.patientHistoryRepository.list(patient.id);
  }
}
