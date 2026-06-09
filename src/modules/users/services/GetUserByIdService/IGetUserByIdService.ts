import { User } from '@/modules/users/entities/User';

export namespace IGetUserByIdService {
  export type Params = {
    id: string;
  };
  export type Response = Omit<User, 'passwordHash'>;
}

export interface IGetUserByIdService {
  execute(params: IGetUserByIdService.Params): Promise<IGetUserByIdService.Response>;
}
