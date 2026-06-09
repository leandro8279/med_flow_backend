import { IPrescriptionsRepository, PrescriptionsRepository } from '@/modules/medical-records/repositories';

export function makePrescriptionsRepository(): IPrescriptionsRepository {
  return new PrescriptionsRepository();
}
