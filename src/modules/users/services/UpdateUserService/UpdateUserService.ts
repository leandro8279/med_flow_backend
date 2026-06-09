import { IHashProvider } from '@/modules/auth/providers/HashProvider';
import { IUsersRepository } from '@/modules/users/repositories/IUsersRepository';

import { ConflictError, ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { IUpdateUserService } from './IUpdateUserService';

export class UpdateUserService implements IUpdateUserService {
  constructor(
    private readonly usersRepository: IUsersRepository,
    private readonly hashProvider: IHashProvider,
  ) {}

  public async execute(params: IUpdateUserService.Params): Promise<IUpdateUserService.Response> {
    const { targetId, actorId, ...rest } = params;
    const user = await this.usersRepository.findById(targetId);

    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND', 'Usuário não encontrado');
    }

    if (params.role && targetId === actorId) {
      throw new ForbiddenError('Administrador não pode alterar o próprio perfil');
    }

    if (params.isBlocked === true && targetId === actorId) {
      throw new ForbiddenError('Administrador não pode bloquear a própria conta');
    }

    if (params.email && params.email !== user.email) {
      const existing = await this.usersRepository.findByEmail(params.email);

      if (existing) {
        throw new ConflictError('USER_EMAIL_CONFLICT', 'E-mail já cadastrado');
      }
    }

    const updateData: Record<string, unknown> = { ...rest };

    if (params.password) {
      updateData['passwordHash'] = await this.hashProvider.generateHash(params.password);
    }

    if (params.blockedUntil !== undefined) {
      updateData['blockedUntil'] = params.blockedUntil ? new Date(params.blockedUntil) : null;
    }

    if (params.crmExpiresAt !== undefined) {
      updateData['crmExpiresAt'] = params.crmExpiresAt ? new Date(params.crmExpiresAt) : null;
    }

    if (updateData['isBlocked'] === false) {
      updateData['failedLoginCount'] = 0;
      updateData['blockedUntil'] = null;
    }

    return this.usersRepository.update(user.id, updateData);
  }
}
