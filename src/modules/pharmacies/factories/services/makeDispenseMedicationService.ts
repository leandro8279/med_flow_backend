import { makeQueueProvider } from '@/modules/appointments/factories/providers/makeQueueProvider';
import { makePrescriptionsRepository } from '@/modules/medical-records/factories/repositories';
import { makeMedicationsRepository } from '@/modules/medications/factories/repositories/makeMedicationsRepository';
import { makePatientsRepository } from '@/modules/patients/factories/repositories';
import {
  makeBatchRepository,
  makeDispensationItemsRepository,
  makeDispensationsRepository,
} from '@/modules/pharmacies/factories/repositories';
import {
  DispenseMedicationService,
  IDispenseMedicationService,
} from '@/modules/pharmacies/services/DispenseMedicationService';

export function makeDispenseMedicationService(): IDispenseMedicationService {
  return new DispenseMedicationService(
    makePrescriptionsRepository(),
    makeBatchRepository(),
    makeMedicationsRepository(),
    makePatientsRepository(),
    makeDispensationsRepository(),
    makeDispensationItemsRepository(),
    makeQueueProvider(),
  );
}
