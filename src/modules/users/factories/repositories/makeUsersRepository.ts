import { IUsersRepository, UsersRepository } from '@/modules/users/repositories';

export function makeUsersRepository(): IUsersRepository {
  return new UsersRepository();
}
