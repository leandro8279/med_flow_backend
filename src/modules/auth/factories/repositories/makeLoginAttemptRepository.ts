import { lLoginAttemptRepository, LoginAttemptRepository } from '@/modules/auth/repositories/LoginAttemptRepository';

export function makeLoginAttemptRepository(): lLoginAttemptRepository {
  return new LoginAttemptRepository();
}
