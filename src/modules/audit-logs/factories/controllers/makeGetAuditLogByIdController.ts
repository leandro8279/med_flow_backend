import { GetAuditLogByIdController } from '@/modules/audit-logs/controllers/GetAuditLogByIdController';
import { makeGetAuditLogByIdService } from '@/modules/audit-logs/factories/services/makeGetAuditLogByIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetAuditLogByIdController() {
  const getAuditLogByIdService = makeGetAuditLogByIdService();
  return ExpressControllerAdapter(new GetAuditLogByIdController(getAuditLogByIdService));
}
