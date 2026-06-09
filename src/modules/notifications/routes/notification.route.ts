import {
  makeConfirmNotificationController,
  makeListNotificationByUserIdController,
  makeListNotificationPreferencesController,
  makeMarkAllNotificationsAsReadController,
  makeMarkNotificationAsReadController,
  makeUpsertNotificationPreferenceController,
} from '@/modules/notifications/factories/controllers';

import { authenticate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate);
router.get('/', makeListNotificationByUserIdController());
router.patch('/:id/read', makeMarkNotificationAsReadController());
router.post('/:id/confirm', makeConfirmNotificationController());
router.patch('/read-all', makeMarkAllNotificationsAsReadController());
router.get('/preferences', makeListNotificationPreferencesController());
router.patch('/preferences/:type', makeUpsertNotificationPreferenceController());

export const notificationRouter = router;
