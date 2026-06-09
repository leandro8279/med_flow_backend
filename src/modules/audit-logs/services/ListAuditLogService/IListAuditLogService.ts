import { AuditLog } from '@/modules/audit-logs/entities/AuditLog';

export namespace IListAuditLogService {
  export type Params = {
    page: number;
    limit: number;
    actorId?: string;
    resource?: string;
    resourceId?: string;
    action?: string;
    from?: string;
    to?: string;
    statusCode?: number;
    ip?: string;
  };
  export type Response = {
    logs: AuditLog[];
    total: number;
  };
}

export interface IListAuditLogService {
  execute(params: IListAuditLogService.Params): Promise<IListAuditLogService.Response>;
}
