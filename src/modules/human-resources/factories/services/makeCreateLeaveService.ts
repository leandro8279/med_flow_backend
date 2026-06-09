import { makeLeaveRepository } from '@/modules/human-resources/factories/repositories';
import { CreateLeaveService, ICreateLeaveService } from '@/modules/human-resources/services/CreateLeaveService';

export function makeCreateLeaveService(): ICreateLeaveService {
  return new CreateLeaveService(makeLeaveRepository());
}
