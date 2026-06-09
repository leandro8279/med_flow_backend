import { ExamCategory, ExamType } from '@/modules/exams/entities/ExamType';

export interface IExamTypesRepository {
  create(params: IExamTypesRepository.Params): Promise<IExamTypesRepository.Result>;
  findById(id: string): Promise<IExamTypesRepository.Result | null>;
  listByCategory(category: ExamCategory): Promise<IExamTypesRepository.Result[]>;
  list(params: IExamTypesRepository.ListParams): Promise<{ examTypes: IExamTypesRepository.Result[]; total: number }>;
  update(id: string, params: IExamTypesRepository.UpdateParams): Promise<IExamTypesRepository.Result>;
}

export namespace IExamTypesRepository {
  export type Params = {
    // TODO: definir os parâmetros de criação
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = ExamType;

  export type UpdateParams = Partial<ExamType>;
}
