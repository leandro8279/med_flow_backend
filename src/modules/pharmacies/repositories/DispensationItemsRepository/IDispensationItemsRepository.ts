import { DispensationItem } from '@/modules/pharmacies/entities/DispensationItem';

export interface IDispensationItemsRepository {
  create(params: IDispensationItemsRepository.Params): Promise<IDispensationItemsRepository.Result>;
}

export namespace IDispensationItemsRepository {
  export type Params = {
    batchId: string;
    quantity: number;
  };

  export type Result = DispensationItem;
}
