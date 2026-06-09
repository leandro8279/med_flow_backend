import { makeLeaveRepository } from '@/modules/human-resources/factories/repositories';
import { ApproveLeaveService, IApproveLeaveService } from '@/modules/human-resources/services/ApproveLeaveService';

export function makeApproveLeaveService(): IApproveLeaveService {
  return new ApproveLeaveService(makeLeaveRepository());
}
