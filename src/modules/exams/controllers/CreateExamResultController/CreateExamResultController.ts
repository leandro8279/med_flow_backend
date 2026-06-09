import { CreateExamResultSchemaType } from '@/modules/exams/schemas';
import { ICreateExamResultService } from '@/modules/exams/services/CreateExamResultService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateExamResultController implements IController {
  constructor(private readonly createExamResultService: ICreateExamResultService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: CreateExamResultSchemaType = request.body;
    const { id: examOrderId } = request.params as { id: string };

    const result = await this.createExamResultService.execute({ ...body, examOrderId, userId });

    return { statusCode: 201, body: result };
  }
}
