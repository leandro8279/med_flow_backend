import { ListAuditLogController } from '@/modules/audit-logs/controllers/ListAuditLogController';
import { makeListAuditLogService } from '@/modules/audit-logs/factories/services/makeListAuditLogService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListAuditLogController() {
  const listAuditLogService = makeListAuditLogService();
  return ExpressControllerAdapter(new ListAuditLogController(listAuditLogService));
}
