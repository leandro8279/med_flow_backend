import { makeBillsRepository } from '@/modules/billing/factories/repositories';
import { GetBillByIdService, IGetBillByIdService } from '@/modules/billing/services/GetBillByIdService';

export function makeGetBillByIdService(): IGetBillByIdService {
  return new GetBillByIdService(makeBillsRepository());
}
