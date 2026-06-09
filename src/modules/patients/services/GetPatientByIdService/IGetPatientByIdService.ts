import { Patient } from '@/modules/patients/entities/Patient';
import { Role } from '@/modules/users/entities/User';

export namespace IGetPatientByIdService {
  export type Params = {
    id: string;
    role: Role;
    userId: string;
  };
  export type Response = Patient;
}

export interface IGetPatientByIdService {
  execute(params: IGetPatientByIdService.Params): Promise<IGetPatientByIdService.Response>;
}
