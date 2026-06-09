import { LoginController } from '@/modules/auth/controllers/LoginController';
import { makeLoginService } from '@/modules/auth/factories/services/makeLoginService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeLoginController() {
  return ExpressControllerAdapter(new LoginController(makeLoginService()));
}
