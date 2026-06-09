import { CreateExamOrderController } from '@/modules/exams/controllers/CreateExamOrderController';
import { makeCreateExamOrderService } from '@/modules/exams/factories/services/makeCreateExamOrderService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateExamOrderController() {
  const createExamOrderService = makeCreateExamOrderService();
  return ExpressControllerAdapter(new CreateExamOrderController(createExamOrderService));
}
