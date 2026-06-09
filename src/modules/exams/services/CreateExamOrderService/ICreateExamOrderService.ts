import { ExamOrder, ExamPriority } from '@/modules/exams/entities/ExamOrder';

export namespace ICreateExamOrderService {
  export type Params = {
    userId: string;
    medicalRecordId: string;
    examTypeId: string;
    priority: ExamPriority;
    clinicalInfo?: string;
  };
  export type Response = ExamOrder;
}

export interface ICreateExamOrderService {
  execute(params: ICreateExamOrderService.Params): Promise<ICreateExamOrderService.Response>;
}
