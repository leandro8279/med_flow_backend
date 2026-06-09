import { IExamTypesRepository, ExamTypesRepository } from '@/modules/exams/repositories';

export function makeExamTypesRepository(): IExamTypesRepository {
  return new ExamTypesRepository();
}
