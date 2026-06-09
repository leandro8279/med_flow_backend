import { UpdateUserController } from '@/modules/users/controllers/UpdateUserController';
import { makeUpdateUserService } from '@/modules/users/factories/services/makeUpdateUserService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeUpdateUserController() {
  const updateUserService = makeUpdateUserService();
  return ExpressControllerAdapter(new UpdateUserController(updateUserService));
}
