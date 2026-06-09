import { CreateExamOrderSchemaType } from '@/modules/exams/schemas';
import { ICreateExamOrderService } from '@/modules/exams/services/CreateExamOrderService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateExamOrderController implements IController {
  constructor(private readonly createExamOrderService: ICreateExamOrderService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const body: CreateExamOrderSchemaType = request.body;

    const result = await this.createExamOrderService.execute({ ...body, userId });

    return { statusCode: 201, body: result };
  }
}
