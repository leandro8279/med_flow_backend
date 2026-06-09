import {
  IMedicationInteractionsRepository,
  MedicationInteractionsRepository,
} from '@/modules/medications/repositories';

export function makeMedicationInteractionsRepository(): IMedicationInteractionsRepository {
  return new MedicationInteractionsRepository();
}
