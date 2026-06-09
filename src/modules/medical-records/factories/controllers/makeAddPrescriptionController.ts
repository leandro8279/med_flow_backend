import { AddPrescriptionController } from '@/modules/medical-records/controllers/AddPrescriptionController';
import { makeAddPrescriptionService } from '@/modules/medical-records/factories/services/makeAddPrescriptionService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAddPrescriptionController() {
  const addPrescriptionService = makeAddPrescriptionService();
  return ExpressControllerAdapter(new AddPrescriptionController(addPrescriptionService));
}
