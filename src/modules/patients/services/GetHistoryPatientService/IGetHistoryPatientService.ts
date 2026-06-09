import { PatientHistory } from '@/modules/patients/entities/PatientHistory';

export namespace IGetHistoryPatientService {
  export type Params = {
    id: string;
  };
  export type Response = PatientHistory[];
}

export interface IGetHistoryPatientService {
  execute(params: IGetHistoryPatientService.Params): Promise<IGetHistoryPatientService.Response>;
}
