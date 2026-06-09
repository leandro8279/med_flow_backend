import { IUsersRepository } from '@/modules/users/repositories/IUsersRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { IDeleteUserService } from './IDeleteUserService';

export class DeleteUserService implements IDeleteUserService {
  constructor(private readonly usersRepository: IUsersRepository) {}

  public async execute(params: IDeleteUserService.Params): Promise<IDeleteUserService.Response> {
    const user = await this.usersRepository.findById(params.id);

    if (!user) {
      throw new NotFoundError('USER_NOT_FOUND', 'Usuário não encontrado');
    }

    return this.usersRepository.delete(user.id);
  }
}
