import { makeHashProvider } from '@/modules/auth/factories/providers/makeHashProvider';
import { makeUsersRepository } from '@/modules/users/factories/repositories';
import { IUpdateUserService, UpdateUserService } from '@/modules/users/services/UpdateUserService';

export function makeUpdateUserService(): IUpdateUserService {
  return new UpdateUserService(makeUsersRepository(), makeHashProvider());
}
