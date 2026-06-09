import { Batch } from '@/modules/pharmacies/entities/Batch';

export interface IBatchRepository {
  create(params: IBatchRepository.CreateParams): Promise<IBatchRepository.Result>;
  update(id: string, params: IBatchRepository.UpdateParams): Promise<IBatchRepository.Result>;
  listBlocked(): Promise<IBatchRepository.Result[]>;
  findById(id: string): Promise<IBatchRepository.Result | null>;
  listExpiringUntil(date: Date): Promise<IBatchRepository.Result[]>;
  listExpiringBatches(date: Date): Promise<IBatchRepository.Result[]>;
  listBlockedBatches(): Promise<IBatchRepository.Result[]>;
  increment(id: string, quantity: number): Promise<void>;
  decrement(id: string, quantity: number): Promise<void>;
}
export namespace IBatchRepository {
  export type Result = Batch;
  export type CreateParams = {
    expirationDate;
    quantity: number;
    medicationId: string;
    supplierId: string;
    batchNumber: string;
    remainingQuantity: number;
    purchasePrice: number;
    manufacturingDate: Date;
  };

  export type UpdateParams = Partial<Batch>;
}
