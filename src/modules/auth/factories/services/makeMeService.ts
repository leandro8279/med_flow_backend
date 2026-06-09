import { IMeService, MeService } from '@/modules/auth/services/MeService';
import { makeUsersRepository } from '@/modules/users/factories/repositories/makeUsersRepository';

export function makeMeService(): IMeService {
  return new MeService(makeUsersRepository());
}
