import { Bill, BillStatus } from '@/modules/billing/entities/Bill';

export namespace IListBillService {
  export type Params = {
    page: number;
    limit: number;
    status: BillStatus;
    patientId: string;
  };
  export type Response = {
    bills: Bill[];
    total: number;
  };
}

export interface IListBillService {
  execute(params: IListBillService.Params): Promise<IListBillService.Response>;
}
