import { PatientHistory } from '@/modules/patients/entities/PatientHistory';

export interface IPatientHistoryRepository {
  create(params: IPatientHistoryRepository.CreateParams): Promise<IPatientHistoryRepository.Result>;
  list(patientId: string): Promise<IPatientHistoryRepository.Result[]>;
}

export namespace IPatientHistoryRepository {
  export type CreateParams = Omit<PatientHistory, 'id' | 'patient' | 'createdAt'>;
  export type Result = PatientHistory;
}
