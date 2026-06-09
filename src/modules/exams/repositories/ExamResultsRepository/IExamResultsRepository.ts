import { ExamResult } from '@/modules/exams/entities/ExamResult';

export interface IExamResultsRepository {
  create(params: IExamResultsRepository.Params): Promise<IExamResultsRepository.Result>;
  findById(id: string): Promise<IExamResultsRepository.Result | null>;
  update(id: string, params: IExamResultsRepository.UpdateParams): Promise<IExamResultsRepository.Result>;
}

export namespace IExamResultsRepository {
  export type Params = {
    validatedAt: Date;
    examOrderId: string;
    isCritical: boolean;
    validatedById: string;
    result: Record<string, unknown>;
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = ExamResult;

  export type UpdateParams = Partial<ExamResult>;
}
