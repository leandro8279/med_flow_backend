import {
  makeGuardiansRepository,
  makePatientHistoryRepository,
  makePatientsRepository,
} from '@/modules/patients/factories/repositories';
import { CreatePatientService, ICreatePatientService } from '@/modules/patients/services/CreatePatientService';

export function makeCreatePatientService(): ICreatePatientService {
  return new CreatePatientService(makePatientsRepository(), makeGuardiansRepository(), makePatientHistoryRepository());
}
