import { CreateBatchController } from '@/modules/medications/controllers/CreateBatchController';
import { makeCreateBatchService } from '@/modules/medications/factories/services/makeCreateBatchService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateBatchController() {
  const createBatchService = makeCreateBatchService();
  return ExpressControllerAdapter(new CreateBatchController(createBatchService));
}
