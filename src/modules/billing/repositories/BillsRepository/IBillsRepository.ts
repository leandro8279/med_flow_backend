import { Bill, BillStatus } from '@/modules/billing/entities/Bill';

export interface IBillsRepository {
  create(params: IBillsRepository.Params): Promise<IBillsRepository.Result>;
  increment(id: string, totalAmount: number): Promise<void>;
  findById(id: string, relations?: Record<string, any>): Promise<IBillsRepository.Result | null>;
  list(params: IBillsRepository.ListParams): Promise<{ bills: IBillsRepository.Result[]; total: number }>;
  update(id: string, params: IBillsRepository.UpdateParams): Promise<IBillsRepository.Result>;
}

export namespace IBillsRepository {
  export type Params = {
    // TODO: definir os parâmetros de criação
  };

  export type ListParams = {
    page: number;
    limit: number;
    status: BillStatus;
    patientId: string;
  };

  export type Result = Bill;

  export type UpdateParams = Partial<Bill>;
}
