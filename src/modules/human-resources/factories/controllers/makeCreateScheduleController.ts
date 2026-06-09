import { CreateScheduleController } from '@/modules/human-resources/controllers/CreateScheduleController';
import { makeCreateScheduleService } from '@/modules/human-resources/factories/services/makeCreateScheduleService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateScheduleController() {
  const createScheduleService = makeCreateScheduleService();
  return ExpressControllerAdapter(new CreateScheduleController(createScheduleService));
}
