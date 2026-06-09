import { MedicationInteraction } from '@/modules/medications/entities/MedicationInteraction';

export interface IMedicationInteractionsRepository {
  create(params: IMedicationInteractionsRepository.Params): Promise<IMedicationInteractionsRepository.Result>;
  listByMedicationId(id: string): Promise<IMedicationInteractionsRepository.Result[]>;
}

export namespace IMedicationInteractionsRepository {
  export type Params = {};

  export type Result = MedicationInteraction;

  export type UpdateParams = Partial<MedicationInteraction>;
}
