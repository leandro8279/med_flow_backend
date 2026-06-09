import { Hospitalization } from '@/modules/hospitalizations/entities/Hospitalization';

export namespace ITransferHospitalizationService {
  export type Params = {
    reason: string;
    userId: string;
    toBedId: string;
    hospitalizationId: string;
  };
  export type Response = Hospitalization;
}

export interface ITransferHospitalizationService {
  execute(params: ITransferHospitalizationService.Params): Promise<ITransferHospitalizationService.Response>;
}
