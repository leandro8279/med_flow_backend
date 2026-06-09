import { Medication } from '@/modules/medications/entities/Medication';

export namespace IGetMedicationByIdService {
  export type Params = {
    medicationId: string;
  };
  export type Response = Medication;
}

export interface IGetMedicationByIdService {
  execute(params: IGetMedicationByIdService.Params): Promise<IGetMedicationByIdService.Response>;
}
