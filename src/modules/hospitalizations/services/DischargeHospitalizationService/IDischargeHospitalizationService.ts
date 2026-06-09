import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';

export namespace IDischargeHospitalizationService {
  export type Params = {
    notes?: string;
    userId: string;
    dischargeReason: string;
    hospitalizationId: string;
    dischargeCondition: string;
  };
  export type Response = Hospitalization;
}

export interface IDischargeHospitalizationService {
  execute(params: IDischargeHospitalizationService.Params): Promise<IDischargeHospitalizationService.Response>;
}
