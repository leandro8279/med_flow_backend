import {
  makeLoginController,
  makeLogoutController,
  makeMeController,
  makeRefreshAuthController,
  makeRegisterController,
} from '@/modules/auth/factories/controllers';
import { logoutSchema, refreshSchema, registerSchema } from '@/modules/auth/schemas';
import { loginSchema } from '@/modules/auth/schemas/loginSchema';

import { authenticate, authorize, authRateLimiter, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();

router.post('/login', authRateLimiter, validate(loginSchema), makeLoginController());
router.post('/register', authenticate, authorize('ADMIN'), validate(registerSchema), makeRegisterController());
router.post('/refresh', validate(refreshSchema), makeRefreshAuthController());
router.post('/logout', authenticate, validate(logoutSchema), makeLogoutController());
router.get('/me', authenticate, makeMeController());

export const authRouter = router;
