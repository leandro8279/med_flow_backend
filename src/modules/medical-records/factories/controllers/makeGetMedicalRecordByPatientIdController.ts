import { GetMedicalRecordByPatientIdController } from '@/modules/medical-records/controllers/GetMedicalRecordByPatientIdController';
import { makeGetMedicalRecordByPatientIdService } from '@/modules/medical-records/factories/services/makeGetMedicalRecordByPatientIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetMedicalRecordByPatientIdController() {
  const getMedicalRecordByPatientIdService = makeGetMedicalRecordByPatientIdService();
  return ExpressControllerAdapter(new GetMedicalRecordByPatientIdController(getMedicalRecordByPatientIdService));
}
