import { ILeaveRepository, LeaveRepository } from '@/modules/human-resources/repositories';

export function makeLeaveRepository(): ILeaveRepository {
  return new LeaveRepository();
}
