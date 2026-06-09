import {
  makeMedicalRecordsRepository,
  makePrescriptionItemsRepository,
  makePrescriptionsRepository,
} from '@/modules/medical-records/factories/repositories';
import {
  AddPrescriptionService,
  IAddPrescriptionService,
} from '@/modules/medical-records/services/AddPrescriptionService';

export function makeAddPrescriptionService(): IAddPrescriptionService {
  return new AddPrescriptionService(
    makePrescriptionsRepository(),
    makeMedicalRecordsRepository(),
    makePrescriptionItemsRepository(),
  );
}
