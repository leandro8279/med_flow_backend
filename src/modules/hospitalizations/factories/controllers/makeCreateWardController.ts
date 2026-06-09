import { CreateWardController } from '@/modules/hospitalizations/controllers/CreateWardController';
import { makeCreateWardService } from '@/modules/hospitalizations/factories/services/makeCreateWardService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateWardController() {
  const createWardService = makeCreateWardService();
  return ExpressControllerAdapter(new CreateWardController(createWardService));
}
