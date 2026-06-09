import { TransferHospitalizationController } from '@/modules/hospitalizations/controllers/TransferHospitalizationController';
import { makeTransferHospitalizationService } from '@/modules/hospitalizations/factories/services/makeTransferHospitalizationService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeTransferHospitalizationController() {
  const transferHospitalizationService = makeTransferHospitalizationService();
  return ExpressControllerAdapter(new TransferHospitalizationController(transferHospitalizationService));
}
