import { AuditLog } from '@/modules/audit-logs/entities/AuditLog';

export namespace IGetAuditLogByIdService {
  export type Params = {
    id: string;
  };
  export type Response = AuditLog;
}

export interface IGetAuditLogByIdService {
  execute(params: IGetAuditLogByIdService.Params): Promise<IGetAuditLogByIdService.Response>;
}
