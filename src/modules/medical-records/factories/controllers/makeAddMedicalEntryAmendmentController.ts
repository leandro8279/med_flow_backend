import { AddMedicalEntryAmendmentController } from '@/modules/medical-records/controllers/AddMedicalEntryAmendmentController';
import { makeAddMedicalEntryAmendmentService } from '@/modules/medical-records/factories/services/makeAddMedicalEntryAmendmentService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAddMedicalEntryAmendmentController() {
  const addMedicalEntryAmendmentService = makeAddMedicalEntryAmendmentService();
  return ExpressControllerAdapter(new AddMedicalEntryAmendmentController(addMedicalEntryAmendmentService));
}
