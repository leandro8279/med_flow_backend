import { Bill } from '@/modules/billing/entities/Bill';

export namespace IApplyDiscountService {
  export type Params = {
    billId: string;
    userId: string;
    discountAmount: number;
  };
  export type Response = Bill;
}

export interface IApplyDiscountService {
  execute(params: IApplyDiscountService.Params): Promise<IApplyDiscountService.Response>;
}
