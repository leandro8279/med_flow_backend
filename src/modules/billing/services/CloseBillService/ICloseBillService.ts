import { Bill } from '@/modules/billing/entities/Bill';

export namespace ICloseBillService {
  export type Params = {
    billId: string;
  };
  export type Response = Bill;
}

export interface ICloseBillService {
  execute(params: ICloseBillService.Params): Promise<ICloseBillService.Response>;
}
