import { AddAdmitController } from '@/modules/hospitalizations/controllers/AddAdmitController';
import { makeAddAdmitService } from '@/modules/hospitalizations/factories/services/makeAddAdmitService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAddAdmitController() {
  const addAdmitService = makeAddAdmitService();
  return ExpressControllerAdapter(new AddAdmitController(addAdmitService));
}
