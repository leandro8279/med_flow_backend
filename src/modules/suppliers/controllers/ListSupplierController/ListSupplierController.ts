import { IListSupplierService } from '@/modules/suppliers/services/ListSupplierService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListSupplierController implements IController {
  constructor(private readonly listSupplierService: IListSupplierService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { search = '' } = request.query;
    const { page, limit } = parsePagination(request.query);

    const { suppliers, total } = await this.listSupplierService.execute({ page, limit, search });

    return { statusCode: 200, body: buildPaginatedResult(suppliers, total, page, limit) };
  }
}
