import { ApplyDiscountController } from '@/modules/billing/controllers/ApplyDiscountController';
import { makeApplyDiscountService } from '@/modules/billing/factories/services/makeApplyDiscountService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeApplyDiscountController() {
  const applyDiscountService = makeApplyDiscountService();
  return ExpressControllerAdapter(new ApplyDiscountController(applyDiscountService));
}
