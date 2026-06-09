import { SignMedicalEntryController } from '@/modules/medical-records/controllers/SignMedicalEntryController';
import { makeSignMedicalEntryService } from '@/modules/medical-records/factories/services/makeSignMedicalEntryService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeSignMedicalEntryController() {
  const signMedicalEntryService = makeSignMedicalEntryService();
  return ExpressControllerAdapter(new SignMedicalEntryController(signMedicalEntryService));
}
