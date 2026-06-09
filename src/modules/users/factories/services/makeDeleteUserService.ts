import { makeUsersRepository } from '@/modules/users/factories/repositories';
import { DeleteUserService, IDeleteUserService } from '@/modules/users/services/DeleteUserService';

export function makeDeleteUserService(): IDeleteUserService {
  const usersRepository = makeUsersRepository();
  return new DeleteUserService(usersRepository);
}
