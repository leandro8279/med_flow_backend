import { User } from '@/modules/users/entities/User';
import { Role } from '@/modules/users/enums/Role';

export interface IRegisterService {
  execute(params: IRegisterService.Params): Promise<IRegisterService.Result>;
}

export namespace IRegisterService {
  export type Params = {
    name: string;
    cpf: string;
    email: string;
    password: string;
    crm?: string | undefined;
    crmState?: string | undefined;
    crmExpiresAt?: string | undefined;
    coren?: string | undefined;
    role: 'ADMIN' | 'DOCTOR' | 'NURSE' | 'RECEPTIONIST' | 'PHARMACIST' | 'FINANCIAL' | 'PATIENT';
  };
  export type Result = Omit<User, 'passwordHash'>;
}
