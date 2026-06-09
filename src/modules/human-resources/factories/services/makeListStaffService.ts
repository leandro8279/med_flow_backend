import { makeStaffRepository } from '@/modules/human-resources/factories/repositories';
import { IListStaffService, ListStaffService } from '@/modules/human-resources/services/ListStaffService';

export function makeListStaffService(): IListStaffService {
  return new ListStaffService(makeStaffRepository());
}
