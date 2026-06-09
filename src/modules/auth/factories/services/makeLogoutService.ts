import { makeAuditLogsRepository } from '@/modules/audit-logs/factories/repositories/makeAuditLogsRepository';
import { makeRefreshTokenRepository } from '@/modules/auth/factories/repositories/makeRefreshTokenRepository';
import { ILogoutService, LogoutService } from '@/modules/auth/services/LogoutService';

export function makeLogoutService(): ILogoutService {
  return new LogoutService(makeRefreshTokenRepository(), makeAuditLogsRepository());
}
