import {
  makeAddBillItemController,
  makeApplyDiscountController,
  makeCloseBillController,
  makeCreateGlosaController,
  makeGetBillByIdController,
  makeListBillController,
  makeListInsurancePlanController,
} from '@/modules/billing/factories/controllers';
import { addBillItemSchema, applyDiscountSchema, createGlosaSchema } from '@/modules/billing/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate);
router.get('/bills', authorize('ADMIN', 'FINANCIAL'), makeListBillController());
router.get('/bills/:id', authorize('ADMIN', 'FINANCIAL'), makeGetBillByIdController());
router.post(
  '/bills/:id/items',
  authorize('ADMIN', 'FINANCIAL'),
  validate(addBillItemSchema),
  makeAddBillItemController(),
);
router.post(
  '/bills/:id/discount',
  authorize('FINANCIAL'),
  validate(applyDiscountSchema),
  makeApplyDiscountController(),
);
router.post('/bills/:id/close', authorize('ADMIN', 'FINANCIAL'), makeCloseBillController());
router.post(
  '/bills/:id/glosas',
  authorize('ADMIN', 'FINANCIAL'),
  validate(createGlosaSchema),
  makeCreateGlosaController(),
);

router.get(
  '/ListInsurancePlan',
  authorize('ADMIN', 'FINANCIAL', 'RECEPTIONIST', 'PATIENT'),
  makeListInsurancePlanController(),
);

export const billingRouter = router;
