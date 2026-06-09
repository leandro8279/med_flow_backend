import { AverstayHospitalizationController } from '@/modules/hospitalizations/controllers/AverstayHospitalizationController';
import { makeAverstayHospitalizationService } from '@/modules/hospitalizations/factories/services/makeAverstayHospitalizationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAverstayHospitalizationController() {
  const averstayHospitalizationService = makeAverstayHospitalizationService();
  return ExpressControllerAdapter(new AverstayHospitalizationController(averstayHospitalizationService));
}
