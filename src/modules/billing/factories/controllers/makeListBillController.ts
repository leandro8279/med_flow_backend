import { ListBillController } from '@/modules/billing/controllers/ListBillController';
import { makeListBillService } from '@/modules/billing/factories/services/makeListBillService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListBillController() {
  const listBillService = makeListBillService();
  return ExpressControllerAdapter(new ListBillController(listBillService));
}
