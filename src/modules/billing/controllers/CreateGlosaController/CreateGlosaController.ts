import { CreateGlosaSchemaType } from '@/modules/billing/schemas';
import { ICreateGlosaService } from '@/modules/billing/services/CreateGlosaService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateGlosaController implements IController {
  constructor(private readonly createGlosaService: ICreateGlosaService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: billId } = request.params as { id: string };
    const body: CreateGlosaSchemaType = request.body;

    const result = await this.createGlosaService.execute({ ...body, billId });

    return { statusCode: 201, body: result };
  }
}
