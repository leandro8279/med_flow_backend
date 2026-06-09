import { MedicationInteraction } from '@/modules/medications/entities/MedicationInteraction';

export namespace IListMedicationInteractionByMedicationIdService {
  export type Params = {
    id: string;
  };
  export type Response = MedicationInteraction[];
}

export interface IListMedicationInteractionByMedicationIdService {
  execute(
    params: IListMedicationInteractionByMedicationIdService.Params,
  ): Promise<IListMedicationInteractionByMedicationIdService.Response>;
}
