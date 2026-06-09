import { ListScheduleController } from '@/modules/human-resources/controllers/ListScheduleController';
import { makeListScheduleService } from '@/modules/human-resources/factories/services/makeListScheduleService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListScheduleController() {
  const listScheduleService = makeListScheduleService();
  return ExpressControllerAdapter(new ListScheduleController(listScheduleService));
}
