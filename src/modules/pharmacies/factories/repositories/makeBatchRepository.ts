import { BatchRepository, IBatchRepository } from '@/modules/pharmacies/repositories';

export function makeBatchRepository(): IBatchRepository {
  return new BatchRepository();
}
