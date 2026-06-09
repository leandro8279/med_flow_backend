import { IStaffRepository, StaffRepository } from '@/modules/human-resources/repositories';

export function makeStaffRepository(): IStaffRepository {
  return new StaffRepository();
}
