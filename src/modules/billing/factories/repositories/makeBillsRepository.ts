import { IBillsRepository, BillsRepository } from '@/modules/billing/repositories';

export function makeBillsRepository(): IBillsRepository {
  return new BillsRepository();
}
