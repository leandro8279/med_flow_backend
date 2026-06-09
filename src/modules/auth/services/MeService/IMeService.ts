import { User } from '@/modules/users/entities/User';

export namespace IMeService {
  export type Params = { userId: string };
  export type Response = Omit<User, 'passwordHash'>;
}

export interface IMeService {
  execute(params: IMeService.Params): Promise<IMeService.Response>;
}
