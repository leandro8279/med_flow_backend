import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories';
import {
  GetAuditLogSummaryService,
  IGetAuditLogSummaryService,
} from '@/modules/audit-logs/services/GetAuditLogSummaryService';
import { makeUsersRepository } from '@/modules/users/factories/repositories';

export function makeGetAuditLogSummaryService(): IGetAuditLogSummaryService {
  return new GetAuditLogSummaryService(makeAuditLogsRepository(), makeUsersRepository());
}
