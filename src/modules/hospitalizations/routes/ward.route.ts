import {
  makeCreateBedController,
  makeCreateWardController,
  makeListBedController,
  makeListWardController,
  makeUpdateBedStatusController,
} from '@/modules/hospitalizations/factories/controllers';
import { createBedSchema, createWardSchema, updateBedStatusSchema } from '@/modules/hospitalizations/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate);
router.get('/wards', authorize('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), makeListWardController());
router.post('/wards', authorize('ADMIN'), validate(createWardSchema), makeCreateWardController());
router.post('/wards/:id/beds', authorize('ADMIN'), validate(createBedSchema), makeCreateBedController());
router.patch(
  '/beds/:id/status',
  authorize('ADMIN', 'NURSE'),
  validate(updateBedStatusSchema),
  makeUpdateBedStatusController(),
);
router.get('/beds', authorize('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), makeListBedController());

export const wardRouter = router;
