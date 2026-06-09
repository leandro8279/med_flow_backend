import { ApproveLeaveController } from '@/modules/human-resources/controllers/ApproveLeaveController';
import { makeApproveLeaveService } from '@/modules/human-resources/factories/services/makeApproveLeaveService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeApproveLeaveController() {
  const approveLeaveService = makeApproveLeaveService();
  return ExpressControllerAdapter(new ApproveLeaveController(approveLeaveService));
}
