import { ListExamOrderController } from '@/modules/exams/controllers/ListExamOrderController';
import { makeListExamOrderService } from '@/modules/exams/factories/services/makeListExamOrderService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListExamOrderController() {
  const listExamOrderService = makeListExamOrderService();
  return ExpressControllerAdapter(new ListExamOrderController(listExamOrderService));
}
