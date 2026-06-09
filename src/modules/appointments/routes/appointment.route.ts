import {
  makeCancelAppointmentController,
  makeConfirmAppointmentController,
  makeCreateAppointmentController,
  makeGetAppointmentByIdController,
  makeListAppointmentController,
  makeListWaitListEntryController,
  makeRescheduleAppointmentController,
} from '@/modules/appointments/factories/controllers';
import {
  cancelAppointmentSchema,
  createAppointmentSchema,
  listAppointmentSchema,
  rescheduleAppointmentSchema,
} from '@/modules/appointments/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();

router.use(authenticate);
router
  .route('/')
  .get(
    authorize('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT'),
    validate(listAppointmentSchema, 'query'),
    makeListAppointmentController(),
  )
  .post(
    authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST'),
    validate(createAppointmentSchema),
    makeCreateAppointmentController(),
  );

router.get(
  '/:id',
  authorize('ADMIN', 'DOCTOR', 'NURSE', 'RECEPTIONIST', 'PATIENT'),
  makeGetAppointmentByIdController(),
);

router.post(
  '/:id/cancel',
  authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST'),
  validate(cancelAppointmentSchema),
  makeCancelAppointmentController(),
);

router.post('/:id/confirm', authorize('ADMIN', 'RECEPTIONIST', 'PATIENT'), makeConfirmAppointmentController());

router.post(
  '/:id/reschedule',
  authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST', 'PATIENT'),
  validate(rescheduleAppointmentSchema),
  makeRescheduleAppointmentController(),
);

router.get(
  '/doctor/:doctorId/waitlist',
  authorize('ADMIN', 'DOCTOR', 'RECEPTIONIST'),
  makeListWaitListEntryController(),
);

export const appointmentRouter = router;
