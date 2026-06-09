import { makeBillsRepository } from '@/modules/billing/factories/repositories';
import { ListBillService, IListBillService } from '@/modules/billing/services/ListBillService';

export function makeListBillService(): IListBillService {
  return new ListBillService(makeBillsRepository());
}
