import { UpdateSupplierSchemaType } from '@/modules/suppliers/schemas';
import { IUpdateSupplierService } from '@/modules/suppliers/services/UpdateSupplierService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class UpdateSupplierController implements IController {
  constructor(private readonly updateSupplierService: IUpdateSupplierService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };
    const body: UpdateSupplierSchemaType = request.body;

    const result = await this.updateSupplierService.execute({ ...body, id });

    return { statusCode: 200, body: result };
  }
}
