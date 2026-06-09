import { authConfig } from '@/config/auth';

import { ITokenProvider } from '@/modules/auth/providers/TokenProvider';
import { IRefreshTokenRepository } from '@/modules/auth/repositories/RefreshTokenRepository';

import { UnauthorizedError } from '@/shared/errors/AppError';

import dayjs from 'dayjs';
import { randomBytes } from 'node:crypto';

import { IRefreshAuthService } from './IRefreshAuthService';

export class RefreshAuthService implements IRefreshAuthService {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly tokenProvider: ITokenProvider,
  ) {}

  public async execute(params: IRefreshAuthService.Params): Promise<IRefreshAuthService.Response> {
    const refreshToken = await this.refreshTokenRepository.findByToken(params.refreshToken);

    if (!refreshToken) throw new UnauthorizedError('Refresh token inválido');

    if (refreshToken.revokedAt) {
      await this.refreshTokenRepository.update(refreshToken.userId, { revokedAt: new Date() });
      throw new UnauthorizedError('Refresh token reutilizado — todos os tokens foram revogados');
    }

    if (refreshToken.usedAt) {
      throw new UnauthorizedError('Refresh token já foi utilizado');
    }

    if (dayjs().isAfter(dayjs(refreshToken.expiresAt))) {
      throw new UnauthorizedError('Refresh token expirado');
    }

    if (!refreshToken.user.isActive) {
      throw new UnauthorizedError('Usuário inativo');
    }

    await this.refreshTokenRepository.updateById(refreshToken.id, { usedAt: new Date() });

    const accessToken = await this.tokenProvider.generateSignature({
      sub: refreshToken.user.id,
      role: refreshToken.user.role,
      name: refreshToken.user.name,
    });

    const newRefreshToken = randomBytes(64).toString('hex');
    await this.refreshTokenRepository.create({
      token: newRefreshToken,
      userId: refreshToken.userId,
      expiresAt: dayjs().add(authConfig.jwt.REFRESH_TOKEN_EXPIRES_DAYS, 'day').toDate(),
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    return { accessToken, refreshToken: newRefreshToken, expiresIn: 15 * 60 };
  }
}
