import { Allergy, AllergySeverity } from '@/modules/patients/entities/Allergy';

export interface IAllergiesRepository {
  create(params: IAllergiesRepository.Params): Promise<IAllergiesRepository.Result>;
  findById(id: string): Promise<IAllergiesRepository.Result | null>;
  list(params: IAllergiesRepository.ListParams): Promise<{ items: IAllergiesRepository.Result[]; total: number }>;
  update(id: string, params: IAllergiesRepository.UpdateParams): Promise<IAllergiesRepository.Result>;
  delete(id: string): Promise<void>;
}

export namespace IAllergiesRepository {
  export type Params = {
    patientId: string;
    substance: string;
    reaction?: string;
    severity: AllergySeverity;
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = Allergy;

  export type UpdateParams = Partial<Allergy>;
}
