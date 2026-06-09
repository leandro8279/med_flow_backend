import {
  makeAddAllergyPatientController,
  makeAddChronicConditionPatientController,
  makeAnonymizePatientController,
  makeCreatePatientController,
  makeDeletePatientController,
  makeExportPatientController,
  makeGetHistoryPatientController,
  makeGetPatientByIdController,
  makeGetTimelinePatientController,
  makeListPatientController,
  makeReactivatePatientController,
  makeRemoveAllergyPatientController,
  makeUpdatePatientController,
} from '@/modules/patients/factories/controllers';
import {
  addAllergyPatientSchema,
  addChronicConditionSchema,
  createPatientSchema,
  patientListQuerySchema,
  updatePatientSchema,
} from '@/modules/patients/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  authorize('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST'),
  validate(patientListQuerySchema, 'query'),
  makeListPatientController(),
);

router.post(
  '/',
  authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST'),
  validate(createPatientSchema),
  makeCreatePatientController(),
);

router
  .route('/:id')
  .get(authorize('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT'), makeGetPatientByIdController())
  .patch(authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST'), validate(updatePatientSchema), makeUpdatePatientController())
  .delete(authorize('ADMIN'), makeDeletePatientController());

router.post('/:id/reactivate', authorize('ADMIN'), makeReactivatePatientController());
router.get('/:id/history', authorize('ADMIN', 'DOCTOR', 'NURSE'), makeGetHistoryPatientController());
router.get('/:id/timeline', authorize('ADMIN', 'DOCTOR', 'NURSE', 'PATIENT'), makeGetTimelinePatientController());
router
  .route('/:id/allergies')
  .post(authorize('ADMIN', 'DOCTOR', 'NURSE'), validate(addAllergyPatientSchema), makeAddAllergyPatientController());

router.delete('/:id/allergies/:allergyId', authorize('ADMIN', 'DOCTOR'), makeRemoveAllergyPatientController());
router.post(
  '/:id/chronic-conditions',
  authorize('ADMIN', 'DOCTOR'),
  validate(addChronicConditionSchema),
  makeAddChronicConditionPatientController(),
);

router.get('/:id/export', authorize('ADMIN', 'PATIENT'), makeExportPatientController());
router.post('/:id/anonymize', authorize('ADMIN'), makeAnonymizePatientController());

export const patientRouter = router;
