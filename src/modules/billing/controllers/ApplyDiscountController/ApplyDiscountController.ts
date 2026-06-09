import { ApplyDiscountSchemaType } from '@/modules/billing/schemas';
import { IApplyDiscountService } from '@/modules/billing/services/ApplyDiscountService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class ApplyDiscountController implements IController {
  constructor(private readonly applyDiscountService: IApplyDiscountService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const userId = request.user.sub;
    const { id: billId } = request.params as { id: string };
    const { discountAmount }: ApplyDiscountSchemaType = request.body;

    const result = await this.applyDiscountService.execute({ discountAmount, billId, userId });

    return { statusCode: 200, body: result };
  }
}
