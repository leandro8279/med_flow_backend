import { makeUsersRepository } from '@/modules/users/factories/repositories';
import { GetUserByIdService, IGetUserByIdService } from '@/modules/users/services/GetUserByIdService';

export function makeGetUserByIdService(): IGetUserByIdService {
  const usersRepository = makeUsersRepository();
  return new GetUserByIdService(usersRepository);
}
