import { AddBillItemSchemaType } from '@/modules/billing/schemas';
import { IAddBillItemService } from '@/modules/billing/services/AddBillItemService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class AddBillItemController implements IController {
  constructor(private readonly addBillItemService: IAddBillItemService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: billId } = request.params as { id: string };
    const body: AddBillItemSchemaType = request.body;

    const result = await this.addBillItemService.execute({ ...body, billId });

    return { statusCode: 201, body: result };
  }
}
