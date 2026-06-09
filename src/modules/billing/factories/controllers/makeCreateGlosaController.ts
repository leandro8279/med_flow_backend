import { CreateGlosaController } from '@/modules/billing/controllers/CreateGlosaController';
import { makeCreateGlosaService } from '@/modules/billing/factories/services/makeCreateGlosaService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateGlosaController() {
  const createGlosaService = makeCreateGlosaService();
  return ExpressControllerAdapter(new CreateGlosaController(createGlosaService));
}
