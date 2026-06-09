import { makeQueueProvider } from '@/modules/appointments/factories/providers/makeQueueProvider';
import { makeExamOrdersRepository, makeExamResultsRepository } from '@/modules/exams/factories/repositories';
import { CreateExamResultService, ICreateExamResultService } from '@/modules/exams/services/CreateExamResultService';

export function makeCreateExamResultService(): ICreateExamResultService {
  return new CreateExamResultService(makeExamResultsRepository(), makeExamOrdersRepository(), makeQueueProvider());
}
