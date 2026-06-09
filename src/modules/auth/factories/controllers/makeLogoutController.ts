import { LogoutController } from '@/modules/auth/controllers/LogoutController';
import { makeLogoutService } from '@/modules/auth/factories/services/makeLogoutService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeLogoutController() {
  return ExpressControllerAdapter(new LogoutController(makeLogoutService()));
}
