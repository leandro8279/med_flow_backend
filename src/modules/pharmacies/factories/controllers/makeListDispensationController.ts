import { ListDispensationController } from '@/modules/pharmacies/controllers/ListDispensationController';
import { makeListDispensationService } from '@/modules/pharmacies/factories/services/makeListDispensationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListDispensationController() {
  const listDispensationService = makeListDispensationService();
  return ExpressControllerAdapter(new ListDispensationController(listDispensationService));
}
