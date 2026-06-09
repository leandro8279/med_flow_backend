import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import { IListPatientService, ListPatientService } from '@/modules/patients/services/ListPatientService';

export function makeListPatientService(): IListPatientService {
  const patientsRepository = makePatientsRepository();
  return new ListPatientService(patientsRepository);
}
