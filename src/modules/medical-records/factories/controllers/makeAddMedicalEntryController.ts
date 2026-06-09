import { AddMedicalEntryController } from '@/modules/medical-records/controllers/AddMedicalEntryController';
import { makeAddMedicalEntryService } from '@/modules/medical-records/factories/services/makeAddMedicalEntryService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeAddMedicalEntryController() {
  const addMedicalEntryService = makeAddMedicalEntryService();
  return ExpressControllerAdapter(new AddMedicalEntryController(addMedicalEntryService));
}
