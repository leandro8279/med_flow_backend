import { Role } from '@/modules/users/entities/User';

export interface ILoginService {
  execute(params: ILoginService.Params): Promise<ILoginService.Result>;
}

export namespace ILoginService {
  export type Params = {
    cpf: string;
    password: string;
    ipAddress: string;
    userAgent: string;
  };

  export type Result = {
    expiresIn: number;
    accessToken: string;
    refreshToken: string;
    user: { id: string; name: string; email: string; role: Role };
  };
}
