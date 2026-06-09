import {
  makeDispenseMedicationController,
  makeListDispensationController,
  makeListMedicationAlertsServiceController,
  makeListMedicationController,
  makeListMedicationInteractionByMedicationIdController,
  makeReturnDispensedMedicationController,
} from '@/modules/pharmacies/factories/controllers';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

import { dispenseMedicationSchema, returnDispensedMedicationSchema } from '../schemas';

const router = Router();
router.use(authenticate);

router.get(
  '/medications',
  authorize('ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST'),
  makeListMedicationController(),
);
router.get(
  '/medications/:id/interactions',
  authorize('ADMIN', 'PHARMACIST', 'DOCTOR'),
  makeListMedicationInteractionByMedicationIdController(),
);
router.get('/stock/alerts', authorize('ADMIN', 'PHARMACIST'), makeListMedicationAlertsServiceController());
router.post(
  '/dispense',
  authorize('ADMIN', 'PHARMACIST'),
  validate(dispenseMedicationSchema),
  makeDispenseMedicationController(),
);
router.post(
  '/returns',
  authorize('ADMIN', 'PHARMACIST'),
  validate(returnDispensedMedicationSchema),
  makeReturnDispensedMedicationController(),
);

router.get('/returns', authorize('ADMIN', 'PHARMACIST'), makeListDispensationController());

export const pharmacyRouter = router;
