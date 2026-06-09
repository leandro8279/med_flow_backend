import { makeHashProvider } from '@/modules/auth/factories/providers/makeHashProvider';
import { IRegisterService, RegisterService } from '@/modules/auth/services/RegisterService';
import { makeUsersRepository } from '@/modules/users/factories/repositories/makeUsersRepository';

export function makeRegisterService(): IRegisterService {
  return new RegisterService(makeUsersRepository(), makeHashProvider());
}
