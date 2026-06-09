import { IExamOrdersRepository, ExamOrdersRepository } from '@/modules/exams/repositories';

export function makeExamOrdersRepository(): IExamOrdersRepository {
  return new ExamOrdersRepository();
}
