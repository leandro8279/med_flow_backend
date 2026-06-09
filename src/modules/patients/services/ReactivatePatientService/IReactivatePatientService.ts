import { Patient } from '@/modules/patients/entities/Patient';

export namespace IReactivatePatientService {
  export type Params = {
    id: string;
  };
  export type Response = Patient;
}

export interface IReactivatePatientService {
  execute(params: IReactivatePatientService.Params): Promise<IReactivatePatientService.Response>;
}
