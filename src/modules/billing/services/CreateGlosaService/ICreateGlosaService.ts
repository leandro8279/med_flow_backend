import { Glosa } from '@/modules/billing/entities/Glosa';

export namespace ICreateGlosaService {
  export type Params = {
    billId: string;
    reason: string;
    amount: number;
    billItemId?: string;
  };
  export type Response = Glosa;
}

export interface ICreateGlosaService {
  execute(params: ICreateGlosaService.Params): Promise<ICreateGlosaService.Response>;
}
