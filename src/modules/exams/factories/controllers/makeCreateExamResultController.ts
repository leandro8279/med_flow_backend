import { CreateExamResultController } from '@/modules/exams/controllers/CreateExamResultController';
import { makeCreateExamResultService } from '@/modules/exams/factories/services/makeCreateExamResultService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateExamResultController() {
  const createExamResultService = makeCreateExamResultService();
  return ExpressControllerAdapter(new CreateExamResultController(createExamResultService));
}
