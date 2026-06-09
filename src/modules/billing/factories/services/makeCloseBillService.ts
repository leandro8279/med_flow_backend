import { makeBillsRepository } from '@/modules/billing/factories/repositories';
import { CloseBillService, ICloseBillService } from '@/modules/billing/services/CloseBillService';

export function makeCloseBillService(): ICloseBillService {
  return new CloseBillService(makeBillsRepository());
}
