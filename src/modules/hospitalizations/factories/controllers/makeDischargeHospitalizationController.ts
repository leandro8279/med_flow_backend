import { DischargeHospitalizationController } from '@/modules/hospitalizations/controllers/DischargeHospitalizationController';
import { makeDischargeHospitalizationService } from '@/modules/hospitalizations/factories/services/makeDischargeHospitalizationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeDischargeHospitalizationController() {
  const dischargeHospitalizationService = makeDischargeHospitalizationService();
  return ExpressControllerAdapter(new DischargeHospitalizationController(dischargeHospitalizationService));
}
