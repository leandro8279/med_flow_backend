import { ExamCategory, ExamType } from '@/modules/exams/entities/ExamType';

export namespace IListExamTypeService {
  export type Params = {
    category: ExamCategory;
  };
  export type Response = ExamType[];
}

export interface IListExamTypeService {
  execute(params: IListExamTypeService.Params): Promise<IListExamTypeService.Response>;
}
