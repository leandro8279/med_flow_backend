import { Glosa } from '@/modules/billing/entities/Glosa';

export interface IGlosaRepository {
  create: (params: IGlosaRepository.CreateParams) => Promise<IGlosaRepository.Result>;
}

export namespace IGlosaRepository {
  export type CreateParams = {
    billId: string;
    reason: string;
    amount: number;
    billItemId?: string;
  };
  export type Result = Glosa;
}
