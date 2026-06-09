import {
  makeAddMedicalEntryAmendmentController,
  makeAddMedicalEntryController,
  makeAddPrescriptionController,
  makeGetMedicalRecordByPatientIdController,
  makeSignMedicalEntryController,
} from '@/modules/medical-records/factories/controllers';
import {
  addMedicalEntryAmendmentSchema,
  addMedicalEntrySchema,
  addPrescriptionSchema,
} from '@/modules/medical-records/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate);

router.get('/patient/:patientId', authorize('ADMIN', 'DOCTOR', 'NURSE'), makeGetMedicalRecordByPatientIdController());
router.post(
  '/:id/entries',
  authorize('ADMIN', 'DOCTOR', 'NURSE'),
  validate(addMedicalEntrySchema),
  makeAddMedicalEntryController(),
);
router.post('/:id/entries/:entryId/sign', authorize('DOCTOR'), makeSignMedicalEntryController());
router.post(
  '/:id/entries/:entryId/amendments',
  authorize('DOCTOR', 'NURSE'),
  validate(addMedicalEntryAmendmentSchema),
  makeAddMedicalEntryAmendmentController(),
);
router.post(
  '/:id/prescriptions',
  authorize('DOCTOR'),
  validate(addPrescriptionSchema),
  makeAddPrescriptionController(),
);

export const medicalRecordRouter = router;
