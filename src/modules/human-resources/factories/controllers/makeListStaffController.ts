import { ListStaffController } from '@/modules/human-resources/controllers/ListStaffController';
import { makeListStaffService } from '@/modules/human-resources/factories/services/makeListStaffService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListStaffController() {
  const listStaffService = makeListStaffService();
  return ExpressControllerAdapter(new ListStaffController(listStaffService));
}
