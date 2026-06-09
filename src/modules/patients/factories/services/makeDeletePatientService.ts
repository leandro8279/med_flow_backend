import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import { DeletePatientService, IDeletePatientService } from '@/modules/patients/services/DeletePatientService';

export function makeDeletePatientService(): IDeletePatientService {
  const patientsRepository = makePatientsRepository();

  return new DeletePatientService(patientsRepository);
}
