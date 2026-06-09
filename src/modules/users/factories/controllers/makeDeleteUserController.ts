import { DeleteUserController } from '@/modules/users/controllers/DeleteUserController';
import { makeDeleteUserService } from '@/modules/users/factories/services/makeDeleteUserService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeDeleteUserController() {
  const deleteUserService = makeDeleteUserService();
  return ExpressControllerAdapter(new DeleteUserController(deleteUserService));
}
