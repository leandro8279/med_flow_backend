import { UpdateBedStatusController } from '@/modules/hospitalizations/controllers/UpdateBedStatusController';
import { makeUpdateBedStatusService } from '@/modules/hospitalizations/factories/services/makeUpdateBedStatusService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeUpdateBedStatusController() {
  const updateBedStatusService = makeUpdateBedStatusService();
  return ExpressControllerAdapter(new UpdateBedStatusController(updateBedStatusService));
}
