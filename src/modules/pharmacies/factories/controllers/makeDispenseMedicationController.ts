import { DispenseMedicationController } from '@/modules/pharmacies/controllers/DispenseMedicationController';
import { makeDispenseMedicationService } from '@/modules/pharmacies/factories/services/makeDispenseMedicationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeDispenseMedicationController() {
  const dispenseMedicationService = makeDispenseMedicationService();
  return ExpressControllerAdapter(new DispenseMedicationController(dispenseMedicationService));
}
