import { RegisterController } from '@/modules/auth/controllers/RegisterController';
import { makeRegisterService } from '@/modules/auth/factories/services/makeRegisterService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeRegisterController() {
  return ExpressControllerAdapter(new RegisterController(makeRegisterService()));
}
