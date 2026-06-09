import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import {
    IReactivatePatientService, ReactivatePatientService
} from '@/modules/patients/services/ReactivatePatientService';

export function makeReactivatePatientService(): IReactivatePatientService {
  return new ReactivatePatientService(makePatientsRepository());
}
