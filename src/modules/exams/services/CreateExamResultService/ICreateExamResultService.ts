import { ExamResult } from '@/modules/exams/entities/ExamResult';

export namespace ICreateExamResultService {
  export type Params = {
    userId: string;
    isCritical: boolean;
    examOrderId: string;
    result: Record<string, unknown>;
  };
  export type Response = ExamResult;
}

export interface ICreateExamResultService {
  execute(params: ICreateExamResultService.Params): Promise<ICreateExamResultService.Response>;
}
