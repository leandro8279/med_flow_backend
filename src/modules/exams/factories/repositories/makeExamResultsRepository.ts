import { IExamResultsRepository, ExamResultsRepository } from '@/modules/exams/repositories';

export function makeExamResultsRepository(): IExamResultsRepository {
  return new ExamResultsRepository();
}
