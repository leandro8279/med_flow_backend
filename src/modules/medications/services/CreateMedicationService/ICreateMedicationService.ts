import { Medication } from '@/modules/medications/entities/Medication';

export namespace ICreateMedicationService {
  export type Params = {
    name: string;
    isControlled: boolean;
    minStock: number;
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

export interface ICreateMedicationService {
  execute(params: ICreateMedicationService.Params): Promise<ICreateMedicationService.Response>;
}
