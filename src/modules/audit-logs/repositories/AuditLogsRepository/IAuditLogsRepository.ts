import { AuditLog } from '@/modules/audit-logs/entities/AuditLog';

export interface IAuditLogsRepository {
  create(params: IAuditLogsRepository.CreateParams): Promise<void>;
  findById(id: string): Promise<IAuditLogsRepository.Result | null>;
  list(params: IAuditLogsRepository.ListParams): Promise<IAuditLogsRepository.ListResult>;
  getAuditStatistics(params: { from?: Date; to?: Date }): Promise<IAuditLogsRepository.AuditStatistics>;
}

export namespace IAuditLogsRepository {
  export type CreateParams = {
    action: string;
    resource: string;
    resourceId?: string;
    actorId?: string | null;
    userId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    details?: Record<string, unknown>;
  };

  export type Result = AuditLog;

  export type ListParams = {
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

  export type ListResult = {
    logs: AuditLog[];
    total: number;
  };

  export type AuditStatistics = {
    byActor: any[];
    byAction: any[];
    byResource: any[];
    deniedCount: number;
    totalCount: number;
  };
}
