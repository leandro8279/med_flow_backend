import { metricsHandler } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();

router.get('/metrics', metricsHandler);

export const metricsRouter = router;
