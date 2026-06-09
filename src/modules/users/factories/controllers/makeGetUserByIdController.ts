import { GetUserByIdController } from '@/modules/users/controllers/GetUserByIdController';
import { makeGetUserByIdService } from '@/modules/users/factories/services/makeGetUserByIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetUserByIdController() {
  const getUserByIdService = makeGetUserByIdService();
  return ExpressControllerAdapter(new GetUserByIdController(getUserByIdService));
}
