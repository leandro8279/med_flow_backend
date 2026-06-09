import { ICloseBillService } from '@/modules/billing/services/CloseBillService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CloseBillController implements IController {
  constructor(private readonly closeBillService: ICloseBillService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: billId } = request.params as { id: string };

    const result = await this.closeBillService.execute({ billId });

    return { statusCode: 200, body: result };
  }
}
