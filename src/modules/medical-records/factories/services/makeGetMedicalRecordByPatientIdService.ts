import { makeMedicalRecordsRepository } from '@/modules/medical-records/factories/repositories';
import {
  GetMedicalRecordByPatientIdService,
  IGetMedicalRecordByPatientIdService,
} from '@/modules/medical-records/services/GetMedicalRecordByPatientIdService';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';

export function makeGetMedicalRecordByPatientIdService(): IGetMedicalRecordByPatientIdService {
  return new GetMedicalRecordByPatientIdService(makeMedicalRecordsRepository(), makePatientsRepository());
}
