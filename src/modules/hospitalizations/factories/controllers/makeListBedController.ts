import { ListBedController } from '@/modules/hospitalizations/controllers/ListBedController';
import { makeListBedService } from '@/modules/hospitalizations/factories/services/makeListBedService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListBedController() {
  const listBedService = makeListBedService();
  return ExpressControllerAdapter(new ListBedController(listBedService));
}
