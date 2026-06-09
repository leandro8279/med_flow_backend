import { makeBillItemsRepository, makeBillsRepository } from '@/modules/billing/factories/repositories';
import { AddBillItemService, IAddBillItemService } from '@/modules/billing/services/AddBillItemService';

export function makeAddBillItemService(): IAddBillItemService {
  return new AddBillItemService(makeBillsRepository(), makeBillItemsRepository());
}
