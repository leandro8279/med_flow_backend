import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import { GetPatientByIdService, IGetPatientByIdService } from '@/modules/patients/services/GetPatientByIdService';

export function makeGetPatientByIdService(): IGetPatientByIdService {
  const patientsRepository = makePatientsRepository();

  return new GetPatientByIdService(patientsRepository);
}
