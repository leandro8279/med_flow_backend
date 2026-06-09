import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';

export namespace IAddAdmitService {
  export type Params = {
    bedId: string;
    dailyRate: number;
    patientId: string;
    admittedAt?: Date;
    insurancePlanId?: string;
    authorizedDays?: number;
    admittingDoctorId: string;
    diagnosisAtAdmission?: string;
  };
  export type Response = Hospitalization;
}

export interface IAddAdmitService {
  execute(params: IAddAdmitService.Params): Promise<IAddAdmitService.Response>;
}
