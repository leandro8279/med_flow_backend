import { ListWardController } from '@/modules/hospitalizations/controllers/ListWardController';
import { makeListWardService } from '@/modules/hospitalizations/factories/services/makeListWardService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListWardController() {
  const listWardService = makeListWardService();
  return ExpressControllerAdapter(new ListWardController(listWardService));
}
