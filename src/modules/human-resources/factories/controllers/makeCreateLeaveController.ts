import { CreateLeaveController } from '@/modules/human-resources/controllers/CreateLeaveController';
import { makeCreateLeaveService } from '@/modules/human-resources/factories/services/makeCreateLeaveService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateLeaveController() {
  const createLeaveService = makeCreateLeaveService();
  return ExpressControllerAdapter(new CreateLeaveController(createLeaveService));
}
