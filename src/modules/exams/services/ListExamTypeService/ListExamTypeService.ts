import { IExamTypesRepository } from '@/modules/exams/repositories';

import { IListExamTypeService } from './IListExamTypeService';

export class ListExamTypeService implements IListExamTypeService {
  constructor(private readonly examTypesRepository: IExamTypesRepository) {}

  public async execute(params: IListExamTypeService.Params): Promise<IListExamTypeService.Response> {
    return this.examTypesRepository.listByCategory(params.category);
  }
}
