import { BlockMedicationBatchController } from '@/modules/medications/controllers/BlockMedicationBatchController';
import { makeBlockMedicationBatchService } from '@/modules/medications/factories/services/makeBlockMedicationBatchService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeBlockMedicationBatchController() {
  const blockMedicationBatchService = makeBlockMedicationBatchService();
  return ExpressControllerAdapter(new BlockMedicationBatchController(blockMedicationBatchService));
}
