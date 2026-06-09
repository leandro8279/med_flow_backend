import { RefreshAuthController } from '@/modules/auth/controllers/RefreshAuthController';
import { makeRefreshAuthService } from '@/modules/auth/factories/services/makeRefreshAuthService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeRefreshAuthController() {
  const refreshAuthService = makeRefreshAuthService();

  return ExpressControllerAdapter(new RefreshAuthController(refreshAuthService));
}
