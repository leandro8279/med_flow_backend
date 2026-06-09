import { IUsersRepository } from '@/modules/users/repositories/IUsersRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { IGetUserByIdService } from './IGetUserByIdService';

export class GetUserByIdService implements IGetUserByIdService {
  constructor(private readonly usersRepository: IUsersRepository) {}

  public async execute(params: IGetUserByIdService.Params): Promise<IGetUserByIdService.Response> {
    const user = await this.usersRepository.findById(params.id);

    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND', 'Usuário não encontrado');
    }

    const { passwordHash, ...rest } = user;

    return rest;
  }
}
