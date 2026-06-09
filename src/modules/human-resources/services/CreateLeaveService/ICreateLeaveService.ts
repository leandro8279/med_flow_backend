import { Leave, LeaveType } from '@/modules/human-resources/entities/Leave';

export namespace ICreateLeaveService {
  export type Params = {
    staffId: string;
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason?: string;
  };
  export type Response = Leave;
}

export interface ICreateLeaveService {
  execute(params: ICreateLeaveService.Params): Promise<ICreateLeaveService.Response>;
}
