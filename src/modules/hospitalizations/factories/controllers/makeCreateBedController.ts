import { CreateBedController } from '@/modules/hospitalizations/controllers/CreateBedController';
import { makeCreateBedService } from '@/modules/hospitalizations/factories/services/makeCreateBedService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateBedController() {
  const createBedService = makeCreateBedService();
  return ExpressControllerAdapter(new CreateBedController(createBedService));
}
