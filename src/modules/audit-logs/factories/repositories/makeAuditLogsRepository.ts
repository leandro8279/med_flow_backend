import { AuditLogsRepository, IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';

export function makeAuditLogsRepository(): IAuditLogsRepository {
  return new AuditLogsRepository();
}
