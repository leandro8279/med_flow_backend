import { ListUserController } from '@/modules/users/controllers/ListUserController';
import { makeListUserService } from '@/modules/users/factories/services/makeListUserService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListUserController() {
  const listUserService = makeListUserService();
  return ExpressControllerAdapter(new ListUserController(listUserService));
}
