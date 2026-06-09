import { AddBillItemController } from '@/modules/billing/controllers/AddBillItemController';
import { makeAddBillItemService } from '@/modules/billing/factories/services/makeAddBillItemService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAddBillItemController() {
  const addBillItemService = makeAddBillItemService();
  return ExpressControllerAdapter(new AddBillItemController(addBillItemService));
}
