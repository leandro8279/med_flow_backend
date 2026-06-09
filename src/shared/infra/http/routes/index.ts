import { appointmentRouter } from '@/modules/appointments/routes/appointment.route';
import { auditLogRouter } from '@/modules/audit-logs/routes/audit-log.route';
import { authRouter } from '@/modules/auth/routes/auth.route';
import { billingRouter } from '@/modules/billing/routes/billing.route';
import { examRouter } from '@/modules/exams/routes/exam.route';
import { hospitalizationRouter } from '@/modules/hospitalizations/routes/hospitalization.route';
import { wardRouter } from '@/modules/hospitalizations/routes/ward.route';
import { humanResourcesRouter } from '@/modules/human-resources/routes/human-resource.route';
import { medicalRecordRouter } from '@/modules/medical-records/routes/medical-record.route';
import { medicationRouter } from '@/modules/medications/routes/medication.route';
import { metricsRouter } from '@/modules/metrics/routes/metric.route';
import { notificationRouter } from '@/modules/notifications/routes/notification.route';
import { patientRouter } from '@/modules/patients/routes/patient.route';
import { pharmacyRouter } from '@/modules/pharmacies/routes/pharmacy.route';
import { suppliersRouter } from '@/modules/suppliers/routes/supplier.route';
import { usersRouter } from '@/modules/users/routes/users.route';

import { Router } from 'express';

const router = Router();

router.use('/auth', authRouter);
router.use('/users', usersRouter);
router.use('/patients', patientRouter);
router.use('/appointments', appointmentRouter);
router.use('/hospitalizations', hospitalizationRouter);
router.use('/wards', wardRouter);
router.use('/medical-records', medicalRecordRouter);
router.use('/pharmacy', pharmacyRouter);
router.use('/medications', medicationRouter);
router.use('/suppliers', suppliersRouter);
router.use('/exams', examRouter);
router.use('/billing', billingRouter);
router.use('/human-resources', humanResourcesRouter);
router.use('/notifications', notificationRouter);
router.use('/audit-logs', auditLogRouter);
router.use('/', metricsRouter);

export { router };
