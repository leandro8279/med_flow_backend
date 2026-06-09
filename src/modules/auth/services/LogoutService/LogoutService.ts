import { IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';

import { IRefreshTokenRepository } from '../../repositories/RefreshTokenRepository';
import { ILogoutService } from './ILogoutService';

export class LogoutService implements ILogoutService {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly auditLogsRepository: IAuditLogsRepository,
  ) {}

  public async execute(params: ILogoutService.Params): Promise<ILogoutService.Response> {
    if (params.refreshToken) {
      await this.refreshTokenRepository.updateByTokenAndUserId(params.userId, params.refreshToken, {
        revokedAt: new Date(),
      });
    } else {
      await this.refreshTokenRepository.update(params.userId, {
        revokedAt: new Date(),
      });
    }

    await this.auditLogsRepository.create({ userId: params.userId, action: 'LOGOUT', resource: 'auth' });
  }
}
