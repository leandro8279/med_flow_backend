import { IUsersRepository } from '@/modules/users/repositories/IUsersRepository';

import { IListUserService } from './IListUserService';

export class ListUserService implements IListUserService {
  constructor(private readonly usersRepository: IUsersRepository) {}

  public async execute(params: IListUserService.Params): Promise<IListUserService.Response> {
    const { total, users } = await this.usersRepository.list(params);

    users.map((user) => ({ ...user, passwordHash: undefined }));

    return { users, total };
  }
}
