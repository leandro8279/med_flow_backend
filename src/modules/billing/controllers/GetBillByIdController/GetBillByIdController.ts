import { IGetBillByIdService } from '@/modules/billing/services/GetBillByIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetBillByIdController implements IController {
  constructor(private readonly getBillByIdService: IGetBillByIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: billId } = request.params as { id: string };

    const result = await this.getBillByIdService.execute({ billId });

    return { statusCode: 200, body: result };
  }
}
