import { makeMedicationsRepository } from '@/modules/medications/factories/repositories';
import {
  BlockMedicationBatchService,
  IBlockMedicationBatchService,
} from '@/modules/medications/services/BlockMedicationBatchService';
import { makeBatchRepository } from '@/modules/pharmacies/factories/repositories';

export function makeBlockMedicationBatchService(): IBlockMedicationBatchService {
  return new BlockMedicationBatchService(makeBatchRepository(), makeMedicationsRepository());
}
