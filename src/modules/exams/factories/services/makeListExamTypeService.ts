import { makeExamTypesRepository } from '@/modules/exams/factories/repositories';
import { ListExamTypeService, IListExamTypeService } from '@/modules/exams/services/ListExamTypeService';

export function makeListExamTypeService(): IListExamTypeService {
  return new ListExamTypeService(makeExamTypesRepository());
}
