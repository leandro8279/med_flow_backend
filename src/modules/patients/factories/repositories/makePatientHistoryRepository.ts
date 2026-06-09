import {
  IPatientHistoryRepository,
  PatientHistoryRepository,
} from '@/modules/patients/repositories/PatientHistoryRepository';

export function makePatientHistoryRepository(): IPatientHistoryRepository {
  return new PatientHistoryRepository();
}
