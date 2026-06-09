import { Medication } from '@/modules/medications/entities/Medication';

export namespace IUpdateMedicationService {
  export type Params = {
    id: string;
    isControlled: boolean;
    minStock: number;
    name?: string;
    genericName?: string;
    activeIngredient?: string;
    concentration?: string;
    pharmaceuticalForm?: string;
    manufacturer?: string;
    anvisa?: string;
    controlledClass?: string;
  };
  export type Response = Medication;
}

export interface IUpdateMedicationService {
  execute(params: IUpdateMedicationService.Params): Promise<IUpdateMedicationService.Response>;
}
