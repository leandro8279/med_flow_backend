import { makeExamOrdersRepository } from '@/modules/exams/factories/repositories';
import { ListExamOrderService, IListExamOrderService } from '@/modules/exams/services/ListExamOrderService';

export function makeListExamOrderService(): IListExamOrderService {
  return new ListExamOrderService(makeExamOrdersRepository());
}
