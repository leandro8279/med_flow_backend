import { BillItem } from '@/modules/billing/entities/BillItem';

export namespace IAddBillItemService {
  export type Params = {
    billId: string;
    description: string;
    quantity: number;
    unitPrice: number;
    tussCode?: string;
    cbhpmCode?: string;
  };
  export type Response = BillItem;
}

export interface IAddBillItemService {
  execute(params: IAddBillItemService.Params): Promise<IAddBillItemService.Response>;
}
