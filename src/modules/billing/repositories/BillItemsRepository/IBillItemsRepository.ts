import { BillItem } from '@/modules/billing/entities/BillItem';

export interface IBillItemsRepository {
  create(params: IBillItemsRepository.Params): Promise<IBillItemsRepository.Result>;
}

export namespace IBillItemsRepository {
  export type Params = {
    billId: string;
    quantity: number;
    unitPrice: number;
    tussCode?: string;
    cbhpmCode?: string;
    totalPrice: number;
    description: string;
  };

  export type Result = BillItem;
}
