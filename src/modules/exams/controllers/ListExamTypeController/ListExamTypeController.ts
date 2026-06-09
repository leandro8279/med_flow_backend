import { IListExamTypeService } from '@/modules/exams/services/ListExamTypeService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListExamTypeController implements IController {
  constructor(private readonly listExamTypeService: IListExamTypeService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { category = '' } = request.query;

    const result = await this.listExamTypeService.execute({ category });

    return { statusCode: 200, body: result };
  }
}
