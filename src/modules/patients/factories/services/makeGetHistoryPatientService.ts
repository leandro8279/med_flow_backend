import {
    makePatientHistoryRepository, makePatientsRepository
} from '@/modules/patients/factories/repositories';
import {
    GetHistoryPatientService, IGetHistoryPatientService
} from '@/modules/patients/services/GetHistoryPatientService';

export function makeGetHistoryPatientService(): IGetHistoryPatientService {
  return new GetHistoryPatientService(makePatientsRepository(), makePatientHistoryRepository());
}
