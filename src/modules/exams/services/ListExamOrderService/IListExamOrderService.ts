import { ExamOrder, ExamOrderStatus } from '@/modules/exams/entities/ExamOrder';

export namespace IListExamOrderService {
  export type Params = {
    status: ExamOrderStatus;
    medicalRecordId: string;
  };
  export type Response = ExamOrder[];
}

export interface IListExamOrderService {
  execute(params: IListExamOrderService.Params): Promise<IListExamOrderService.Response>;
}
