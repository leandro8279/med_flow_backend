import { IExamOrdersRepository } from '@/modules/exams/repositories';

import { IListExamOrderService } from './IListExamOrderService';

export class ListExamOrderService implements IListExamOrderService {
  constructor(private readonly examOrdersRepository: IExamOrdersRepository) {}

  public async execute(params: IListExamOrderService.Params): Promise<IListExamOrderService.Response> {
    return this.examOrdersRepository.list(params);
  }
}
