import { CloseBillController } from '@/modules/billing/controllers/CloseBillController';
import { makeCloseBillService } from '@/modules/billing/factories/services/makeCloseBillService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCloseBillController() {
  const closeBillService = makeCloseBillService();
  return ExpressControllerAdapter(new CloseBillController(closeBillService));
}
