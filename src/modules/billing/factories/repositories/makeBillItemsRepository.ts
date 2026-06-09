import { IBillItemsRepository, BillItemsRepository } from '@/modules/billing/repositories';

export function makeBillItemsRepository(): IBillItemsRepository {
  return new BillItemsRepository();
}
