import {
  makeDeleteUserController,
  makeGetUserByIdController,
  makeListUserController,
  makeUpdateUserController,
} from '@/modules/users/factories/controllers';
import { updateUserSchema } from '@/modules/users/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();

router.get('/', authenticate, authorize('ADMIN'), makeListUserController());
router.get('/:id', authenticate, authorize('ADMIN'), makeGetUserByIdController());
router.patch('/:id', authenticate, authorize('ADMIN'), validate(updateUserSchema), makeUpdateUserController());
router.delete('/:id', authenticate, authorize('ADMIN'), makeDeleteUserController());

export const usersRouter = router;
