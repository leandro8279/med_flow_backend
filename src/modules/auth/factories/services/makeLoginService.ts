import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories/makeAuditLogsRepository';
import { makeHashProvider } from '@/modules/auth/factories/providers/makeHashProvider';
import { makeTokenProvider } from '@/modules/auth/factories/providers/makeTokenProvider';
import { makeLoginAttemptRepository } from '@/modules/auth/factories/repositories/makeLoginAttemptRepository';
import { makeRefreshTokenRepository } from '@/modules/auth/factories/repositories/makeRefreshTokenRepository';
import { ILoginService, LoginService } from '@/modules/auth/services/LoginService';
import { makeUsersRepository } from '@/modules/users/factories/repositories/makeUsersRepository';

export function makeLoginService(): ILoginService {
  return new LoginService(
    makeUsersRepository(),
    makeLoginAttemptRepository(),
    makeRefreshTokenRepository(),
    makeAuditLogsRepository(),
    makeHashProvider(),
    makeTokenProvider(),
  );
}
