import { Hospitalization, HospitalizationStatus } from '@/modules/hospitalizations/entities/Hospitalization';

export namespace IListHospitalizationService {
  export type Params = {
    page: number;
    limit: number;
    patientId: string;
    status: HospitalizationStatus;
  };
  export type Response = {
    hospitalizations: Hospitalization[];
    total: number;
  };
}

export interface IListHospitalizationService {
  execute(params: IListHospitalizationService.Params): Promise<IListHospitalizationService.Response>;
}
