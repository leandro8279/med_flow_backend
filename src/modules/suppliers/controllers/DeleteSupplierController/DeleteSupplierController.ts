import { IDeleteSupplierService } from '@/modules/suppliers/services/DeleteSupplierService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';

export class DeleteSupplierController implements IController {
  constructor(private readonly deleteSupplierService: IDeleteSupplierService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { id } = request.params as { id: string };

    await this.deleteSupplierService.execute({ id });

    return { statusCode: 204, body: null };
  }
}
