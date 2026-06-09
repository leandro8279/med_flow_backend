import { IGetSupplierByIdService } from '@/modules/suppliers/services/GetSupplierByIdService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class GetSupplierByIdController implements IController {
  constructor(private readonly getSupplierByIdService: IGetSupplierByIdService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id: supplierId } = request.params as { id: string };

    const result = await this.getSupplierByIdService.execute({ supplierId });

    return { statusCode: 200, body: result };
  }
}
