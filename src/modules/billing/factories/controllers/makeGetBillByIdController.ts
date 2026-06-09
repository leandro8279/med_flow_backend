import { GetBillByIdController } from '@/modules/billing/controllers/GetBillByIdController';
import { makeGetBillByIdService } from '@/modules/billing/factories/services/makeGetBillByIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetBillByIdController() {
  const getBillByIdService = makeGetBillByIdService();
  return ExpressControllerAdapter(new GetBillByIdController(getBillByIdService));
}
