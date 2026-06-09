import { ListInsurancePlanController } from '@/modules/billing/controllers/ListInsurancePlanController';
import { makeListInsurancePlanService } from '@/modules/billing/factories/services/makeListInsurancePlanService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListInsurancePlanController() {
  const listInsurancePlanService = makeListInsurancePlanService();
  return ExpressControllerAdapter(new ListInsurancePlanController(listInsurancePlanService));
}
