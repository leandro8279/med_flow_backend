import { Bill } from '@/modules/billing/entities/Bill';

export namespace IGetBillByIdService {
  export type Params = {
    billId: string;
  };
  export type Response = Bill;
}

export interface IGetBillByIdService {
  execute(params: IGetBillByIdService.Params): Promise<IGetBillByIdService.Response>;
}
