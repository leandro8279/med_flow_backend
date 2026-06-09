import { Batch } from '@/modules/pharmacies/entities/Batch';

export namespace ICreateBatchService {
  export type Params = {
    medicationId: string;
    batchNumber: string;
    quantity: number;
    expirationDate: string;
    purchasePrice: number;
    supplierId?: string;
    manufacturingDate?: string;
  };
  export type Response = {
    batch: Batch;
    warnings: { code: string; message: string }[];
  };
}

export interface ICreateBatchService {
  execute(params: ICreateBatchService.Params): Promise<ICreateBatchService.Response>;
}
