import {
  makeGetAuditLogByIdController,
  makeGetAuditLogSummaryController,
  makeListAuditLogController,
} from '@/modules/audit-logs/factories/controllers';
import { getAuditLogSummarySchema, listAuditLogSchema } from '@/modules/audit-logs/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate, authorize('ADMIN'));
router.get('/', validate(listAuditLogSchema, 'query'), makeListAuditLogController());
router.get('/summary', validate(getAuditLogSummarySchema, 'query'), makeGetAuditLogSummaryController());
router.get('/:id', makeGetAuditLogByIdController());

export const auditLogRouter = router;
