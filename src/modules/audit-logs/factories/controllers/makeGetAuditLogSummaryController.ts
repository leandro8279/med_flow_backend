import { GetAuditLogSummaryController } from '@/modules/audit-logs/controllers/GetAuditLogSummaryController';
import { makeGetAuditLogSummaryService } from '@/modules/audit-logs/factories/services/makeGetAuditLogSummaryService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetAuditLogSummaryController() {
  const getAuditLogSummaryService = makeGetAuditLogSummaryService();
  return ExpressControllerAdapter(new GetAuditLogSummaryController(getAuditLogSummaryService));
}
