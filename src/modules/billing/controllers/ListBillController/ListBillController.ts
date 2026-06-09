import { IListBillService } from '@/modules/billing/services/ListBillService';

import { IController, IRequest, IResponse } from '@/shared/infra/http/protocols';
import { buildPaginatedResult, parsePagination } from '@/shared/utils/pagination';

export class ListBillController implements IController {
  constructor(private readonly listBillService: IListBillService) {}

  public async handle(request: IRequest): Promise<IResponse> {
    const { status = '', patientId = '' } = request.query;
    const { page, limit } = parsePagination(request.query);

    const { bills, total } = await this.listBillService.execute({ status, patientId, limit, page });

    return { statusCode: 200, body: buildPaginatedResult(bills, total, page, limit) };
  }
}
