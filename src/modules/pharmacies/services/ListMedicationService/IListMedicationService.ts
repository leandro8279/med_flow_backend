import { Medication } from '@/modules/medications/entities/Medication';

export namespace IListMedicationService {
  export type Params = {
    page: number;
    limit: number;
    search: string;
    isControlled: boolean;
  };
  export type Response = { medications: Medication[]; total: number };
}

export interface IListMedicationService {
  execute(params: IListMedicationService.Params): Promise<IListMedicationService.Response>;
}
