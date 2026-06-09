import { Role, User } from '@/modules/users/entities/User';

export namespace IUpdateUserService {
  export type Params = {
    targetId: string;
    actorId: string;
    role?: Role;
    isBlocked?: boolean;
    name?: string;
    email?: string;
    password?: string;
    blockedUntil?: string;
    crmExpiresAt?: string;
    isActive?: boolean;
    crm?: string;
    crmState?: string;
    coren?: string;
  };
  export type Response = Omit<User, 'passwordHash'>;
}

export interface IUpdateUserService {
  execute(params: IUpdateUserService.Params): Promise<IUpdateUserService.Response>;
}
