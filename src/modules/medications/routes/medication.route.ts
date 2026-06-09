import {
  makeBlockMedicationBatchController,
  makeCreateBatchController,
  makeCreateMedicationController,
  makeGetMedicationByIdController,
  makeListMedicationController,
  makeListMedicationInteractionByMedicationIdController,
  makeListMedicationStockAlertsController,
  makeUpdateMedicationController,
} from '@/modules/medications/factories/controllers';
import { createBatchSchema, createMedicationSchema, updateMedicationSchema } from '@/modules/medications/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate);

router.get('/', authorize('ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST'), makeListMedicationController());
router.post('/', authorize('ADMIN', 'PHARMACIST'), validate(createMedicationSchema), makeCreateMedicationController());
router.get('/:id', authorize('ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST'), makeGetMedicationByIdController());
router.patch(
  '/:id',
  authorize('ADMIN', 'PHARMACIST'),
  validate(updateMedicationSchema),
  makeUpdateMedicationController(),
);

router.post('/:id/batches', authorize('ADMIN', 'PHARMACIST'), validate(createBatchSchema), makeCreateBatchController());
router.get(
  '/:id/interactions',
  authorize('ADMIN', 'PHARMACIST', 'DOCTOR'),
  makeListMedicationInteractionByMedicationIdController(),
);
router.get('/stock/alerts', authorize('ADMIN', 'PHARMACIST'), makeListMedicationStockAlertsController());
router.post('/:id/batches/:batchId/block', authorize('ADMIN', 'PHARMACIST'), makeBlockMedicationBatchController());

export const medicationRouter = router;
