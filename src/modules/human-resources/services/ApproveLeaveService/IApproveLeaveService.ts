import { Leave } from '@/modules/human-resources/entities/Leave';

export namespace IApproveLeaveService {
  export type Params = {
    leaveId: string;
    userId: string;
  };
  export type Response = Leave;
}

export interface IApproveLeaveService {
  execute(params: IApproveLeaveService.Params): Promise<IApproveLeaveService.Response>;
}
