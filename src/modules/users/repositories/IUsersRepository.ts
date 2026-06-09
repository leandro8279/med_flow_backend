import { Role, User } from '@/modules/users/entities/User';

export interface IUsersRepository {
  create(params: IUsersRepository.Params): Promise<IUsersRepository.Result>;
  update(id: string, params: IUsersRepository.UpdateParams): Promise<IUsersRepository.Result>;
  resetFailedLogin(id: string): Promise<void>;
  findByCPF(cpf: string): Promise<IUsersRepository.Result | null>;
  findById(id: string): Promise<IUsersRepository.Result | null>;
  findByEmail(email: string): Promise<IUsersRepository.Result | null>;
  incrementFailedLogin(id: string): Promise<IUsersRepository.Result>;
  listByIds(ids: string[]): Promise<IUsersRepository.Result[]>;
  list(params: IUsersRepository.ListParams): Promise<{ users: IUsersRepository.Result[]; total: number }>;
  delete(id: string): Promise<void>;
}

export namespace IUsersRepository {
  export type Params = {
    name: string;
    cpf: string;
    email: string;
    role: Role;
    passwordHash: string;
    crm?: string | undefined;
    crmState?: string | undefined;
    crmExpiresAt?: string | undefined;
    coren?: string | undefined;
  };

  export type ListParams = {
    page: number;
    limit: number;
    role: Role;
  };

  export type Result = User;

  export type UpdateParams = Partial<User>;
}
