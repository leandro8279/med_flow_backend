import { Batch } from '@/modules/pharmacies/entities/Batch';

export namespace IBlockMedicationBatchService {
  export type Params = {
    reason: string;
    batchId: string;
    medicationId: string;
  };
  export type Response = Batch;
}

export interface IBlockMedicationBatchService {
  execute(params: IBlockMedicationBatchService.Params): Promise<IBlockMedicationBatchService.Response>;
}
