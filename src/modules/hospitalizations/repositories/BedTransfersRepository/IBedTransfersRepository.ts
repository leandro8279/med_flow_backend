import { BedTransfer } from '@/modules/hospitalizations/entities/BedTransfer';

export interface IBedTransfersRepository {
  create(params: IBedTransfersRepository.Params): Promise<IBedTransfersRepository.Result>;
}

export namespace IBedTransfersRepository {
  export type Params = Omit<BedTransfer, 'id' | 'hospitalization' | 'fromBed' | 'toBed' | 'transferredAt'>;

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = BedTransfer;

  export type UpdateParams = Partial<BedTransfer>;
}
