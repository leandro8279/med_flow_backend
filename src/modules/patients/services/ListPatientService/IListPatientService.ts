import { Patient } from '@/modules/patients/entities/Patient';

export namespace IListPatientService {
  export type Params = {
    page: number;
    limit: number;
    search: string | undefined;
    isActive: boolean | undefined;
  };
  export type Response = {
    patients: Patient[];
    total: number;
  };
}

export interface IListPatientService {
  execute(params: IListPatientService.Params): Promise<IListPatientService.Response>;
}
