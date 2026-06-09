import { CreateSupplierSchemaType } from '@/modules/suppliers/schemas';
import { ICreateSupplierService } from '@/modules/suppliers/services/CreateSupplierService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class CreateSupplierController implements IController {
  constructor(private readonly createSupplierService: ICreateSupplierService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const body: CreateSupplierSchemaType = request.body;

    const result = await this.createSupplierService.execute(body);

    return { statusCode: 201, body: result };
  }
}
