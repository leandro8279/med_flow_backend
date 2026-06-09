import { Medication } from '@/modules/medications/entities/Medication';

export interface IMedicationsRepository {
  create(params: IMedicationsRepository.CreateParams): Promise<IMedicationsRepository.Result>;
  update(id: string, params: IMedicationsRepository.UpdateParams): Promise<IMedicationsRepository.Result>;
  list(
    params: IMedicationsRepository.ListParams,
  ): Promise<{ medications: IMedicationsRepository.Result[]; total: number }>;
  findById(id: string): Promise<IMedicationsRepository.Result | null>;
  findByIdWithAvailableBatches(id: string): Promise<IMedicationsRepository.Result | null>;
  listLowStock(): Promise<IMedicationsRepository.Result[]>;
  increment(id: string, quantity: number): Promise<void>;
  decrement(id: string, quantity: number): Promise<void>;
}

export namespace IMedicationsRepository {
  export type CreateParams = {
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

  export type ListParams = {
    page: number;
    limit: number;
    search: string;
    isControlled: boolean;
  };

  export type Result = Medication;

  export type UpdateParams = Partial<Medication>;
}
