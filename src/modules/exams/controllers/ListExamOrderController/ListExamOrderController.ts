import { IListExamOrderService } from '@/modules/exams/services/ListExamOrderService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ListExamOrderController implements IController {
  constructor(private readonly listExamOrderService: IListExamOrderService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { status = '', medicalRecordId = '' } = request.query;

    const result = await this.listExamOrderService.execute({ medicalRecordId, status });

    return { statusCode: 200, body: result };
  }
}
