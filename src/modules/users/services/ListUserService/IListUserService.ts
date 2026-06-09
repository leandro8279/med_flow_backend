import { Role, User } from '@/modules/users/entities/User';

export namespace IListUserService {
  export type Params = {
    page: number;
    limit: number;
    role: Role;
  };
  export type Response = { users: User[]; total: number };
}

export interface IListUserService {
  execute(params: IListUserService.Params): Promise<IListUserService.Response>;
}
