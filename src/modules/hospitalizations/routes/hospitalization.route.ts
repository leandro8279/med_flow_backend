import {
  makeAddAdmitController,
  makeAverstayHospitalizationController,
  makeDischargeHospitalizationController,
  makeListBedController,
  makeListHospitalizationController,
  makeTransferHospitalizationController,
} from '@/modules/hospitalizations/factories/controllers';
import {
  addAdmitSchema,
  dischargeHospitalizationSchema,
  transferHospitalizationSchema,
} from '@/modules/hospitalizations/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate);

router.get('/', authorize('ADMIN', 'DOCTOR', 'NURSE'), makeListHospitalizationController());
router.post('/admit', authorize('ADMIN', 'DOCTOR'), validate(addAdmitSchema), makeAddAdmitController());
router.post(
  '/:id/discharge',
  authorize('ADMIN', 'DOCTOR'),
  validate(dischargeHospitalizationSchema),
  makeDischargeHospitalizationController(),
);
router.post(
  '/:id/transfer',
  authorize('ADMIN', 'DOCTOR', 'NURSE'),
  validate(transferHospitalizationSchema),
  makeTransferHospitalizationController(),
);

router.get('/AverstayHospitalization', authorize('ADMIN', 'DOCTOR', 'NURSE'), makeAverstayHospitalizationController());
router.get('/beds', authorize('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'), makeListBedController());

export const hospitalizationRouter = router;
