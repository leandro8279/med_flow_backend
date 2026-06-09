import {
  makeCreateExamOrderController,
  makeCreateExamResultController,
  makeListExamOrderController,
  makeListExamTypeController,
} from '@/modules/exams/factories/controllers';
import { createExamOrderSchema, createExamResultSchema } from '@/modules/exams/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate);
router.get('/types', authorize('ADMIN', 'DOCTOR', 'NURSE', 'PHARMACIST', 'RECEPTIONIST'), makeListExamTypeController());
router.post('/orders', authorize('DOCTOR'), validate(createExamOrderSchema), makeCreateExamOrderController());
router.get('/orders', authorize('ADMIN', 'DOCTOR', 'NURSE'), makeListExamOrderController());
router.post(
  '/orders/:id/result',
  authorize('ADMIN', 'DOCTOR'),
  validate(createExamResultSchema),
  makeCreateExamResultController(),
);

export const examRouter = router;
