import { ListExamTypeController } from '@/modules/exams/controllers/ListExamTypeController';
import { makeListExamTypeService } from '@/modules/exams/factories/services/makeListExamTypeService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListExamTypeController() {
  const listExamTypeService = makeListExamTypeService();
  return ExpressControllerAdapter(new ListExamTypeController(listExamTypeService));
}
