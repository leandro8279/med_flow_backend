import { makeBillsRepository } from '@/modules/billing/factories/repositories';
import { ApplyDiscountService, IApplyDiscountService } from '@/modules/billing/services/ApplyDiscountService';

export function makeApplyDiscountService(): IApplyDiscountService {
  return new ApplyDiscountService(makeBillsRepository());
}
