import { makeUsersRepository } from '@/modules/users/factories/repositories';
import { IListUserService, ListUserService } from '@/modules/users/services/ListUserService';

export function makeListUserService(): IListUserService {
  return new ListUserService(makeUsersRepository());
}
