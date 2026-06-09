import { ListHospitalizationController } from '@/modules/hospitalizations/controllers/ListHospitalizationController';
import { makeListHospitalizationService } from '@/modules/hospitalizations/factories/services/makeListHospitalizationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListHospitalizationController() {
  const listHospitalizationService = makeListHospitalizationService();
  return ExpressControllerAdapter(new ListHospitalizationController(listHospitalizationService));
}
