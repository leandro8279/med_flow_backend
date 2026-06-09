import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import { CreateBatchService, ICreateBatchService } from '@/modules/medications/services/CreateBatchService';
import { makeBatchRepository } from '@/modules/pharmacies/factories/repositories';

export function makeCreateBatchService(): ICreateBatchService {
  return new CreateBatchService(makeBatchRepository(), makeMedicationsRepository());
}
