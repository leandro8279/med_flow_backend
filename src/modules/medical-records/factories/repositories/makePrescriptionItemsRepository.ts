import { IPrescriptionItemsRepository, PrescriptionItemsRepository } from '@/modules/medical-records/repositories';

export function makePrescriptionItemsRepository(): IPrescriptionItemsRepository {
  return new PrescriptionItemsRepository();
}
