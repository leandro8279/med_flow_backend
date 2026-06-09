import { IUsersRepository } from '@/modules/users/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IMeService } from './IMeService';

export class MeService implements IMeService {
  constructor(private readonly usersRepository: IUsersRepository) {}

  public async execute(params: IMeService.Params): Promise<IMeService.Response> {
    let user = await this.usersRepository.findById(params.userId);

    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND', 'Usuário não encontrado');
    }

    const { passwordHash, ...rest } = user;

    return rest;
  }
}
