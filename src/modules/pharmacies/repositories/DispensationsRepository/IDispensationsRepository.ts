import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';

export interface IDispensationsRepository {
  create(params: IDispensationsRepository.Params): Promise<IDispensationsRepository.Result>;
  findById(id: string, relations?: Record<string, unknown>): Promise<IDispensationsRepository.Result | null>;
  update(id: string, params: IDispensationsRepository.UpdateParams): Promise<void>;
  list(params: IDispensationsRepository.ListParams): Promise<IDispensationsRepository.ListResult>;
  listByPatientId(patientId: string): Promise<IDispensationsRepository.Result[]>;
}

export namespace IDispensationsRepository {
  export type Params = {
    patientId: string;
    quantity: number;
    medicationId: string;
    dispensedById: string;
    prescriptionId: string;
    secondCheckBy: string;
  };

  export type Result = Dispensation;
  export type ListResult = {
    total: number;
    dispensations: Dispensation[];
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type UpdateParams = Partial<Dispensation>;
}
