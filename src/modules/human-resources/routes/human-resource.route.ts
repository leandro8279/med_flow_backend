import {
  makeApproveLeaveController,
  makeCreateLeaveController,
  makeCreateScheduleController,
  makeListScheduleController,
  makeListStaffController,
} from '@/modules/human-resources/factories/controllers';
import { createLeaveSchema, createScheduleSchema } from '@/modules/human-resources/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate, authorize('ADMIN'));
router.get('/staff', makeListStaffController());
router.post('/schedules', validate(createScheduleSchema), makeCreateScheduleController());
router.get('/schedules', makeListScheduleController());
router.post('/leaves', validate(createLeaveSchema), makeCreateLeaveController());
router.patch('/leaves/:id/approve', makeApproveLeaveController());

export const humanResourcesRouter = router;
