import { authConfig } from '@/config/auth';

import { IAuditLogsRepository } from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { IHashProvider } from '@/modules/auth/providers/HashProvider';
import { ITokenProvider } from '@/modules/auth/providers/TokenProvider';
import { lLoginAttemptRepository } from '@/modules/auth/repositories/LoginAttemptRepository';
import { IRefreshTokenRepository } from '@/modules/auth/repositories/RefreshTokenRepository';
import { IUsersRepository } from '@/modules/users/repositories/IUsersRepository';

import { AppError, BusinessRuleError, UnauthorizedError, ValidationError } from '@/shared/errors/AppError';
import { cleanCPF, maskCPF, validateCPF } from '@/shared/utils/cpf';

import dayjs from 'dayjs';
import { randomBytes } from 'node:crypto';

import { ILoginService } from './ILoginService';

export class LoginService implements ILoginService {
  constructor(
    private readonly usersRepository: IUsersRepository,
    private readonly loginAttemptRepository: lLoginAttemptRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly auditLogsRepository: IAuditLogsRepository,
    private readonly hashProvider: IHashProvider,
    private readonly tokenProvider: ITokenProvider,
  ) {}

  public async execute(params: ILoginService.Params): Promise<ILoginService.Result> {
    const cleanedCPF = cleanCPF(params.cpf);

    if (!validateCPF(cleanedCPF)) {
      throw new ValidationError('CPF inválido');
    }

    const user = await this.usersRepository.findByCPF(params.cpf);

    if (!user) {
      await this.loginAttemptRepository.create({
        success: false,
        cpf: params.cpf,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      });
      throw new UnauthorizedError('CPF ou senha inválidos');
    }

    if (!user.isActive) {
      throw new AppError('USER_INACTIVE', 'Conta desativada. Contate o administrador.', 403);
    }

    if (user.isBlocked && user.blockedUntil && dayjs().isBefore(dayjs(user.blockedUntil))) {
      const remaining = dayjs(user.blockedUntil).diff(dayjs(), 'minute');

      throw new BusinessRuleError(
        'ACCOUNT_BLOCKED',
        `Conta bloqueada por excesso de tentativas. Tente novamente em ${remaining} minuto(s).`,
      );
    } else if (user.isBlocked) {
      await this.usersRepository.resetFailedLogin(user.id);
    }

    const validPassword = await this.hashProvider.compareHash(params.password, user.passwordHash);
    if (!validPassword) {
      const updated = await this.usersRepository.incrementFailedLogin(user.id);
      await this.loginAttemptRepository.create({
        success: false,
        cpf: params.cpf,
        userId: user.id,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      });

      if (updated.isBlocked) {
        throw new BusinessRuleError(
          'ACCOUNT_BLOCKED',
          'Conta bloqueada após 5 tentativas inválidas. Aguarde 30 minutos.',
        );
      }
      throw new UnauthorizedError('CPF ou senha inválidos');
    }

    await this.usersRepository.resetFailedLogin(user.id);
    await this.loginAttemptRepository.create({
      success: true,
      cpf: params.cpf,
      userId: user.id,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });

    const accessToken = await this.tokenProvider.generateSignature({
      sub: user.id,
      role: user.role,
      name: user.name,
    });

    if (user.role !== 'ADMIN') {
      await this.refreshTokenRepository.update(user.id, { revokedAt: new Date() });
    }

    const rawRefreshToken = randomBytes(64).toString('hex');
    await this.refreshTokenRepository.create({
      userId: user.id,
      token: rawRefreshToken,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      expiresAt: dayjs().add(authConfig.jwt.REFRESH_TOKEN_EXPIRES_DAYS, 'day').toDate(),
    });

    await this.auditLogsRepository.create({
      userId: user.id,
      action: 'LOGIN',
      resource: 'auth',
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      details: { cpf: maskCPF(params.cpf), role: user.role },
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: 15 * 60,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }
}
