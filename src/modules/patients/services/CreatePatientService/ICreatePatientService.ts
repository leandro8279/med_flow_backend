import { Gender, Patient } from '@/modules/patients/entities/Patient';

export namespace ICreatePatientService {
  export type Params = {
    userId: string;
    name: string;
    cpf: string;
    birthDate: string;
    gender: Gender | string;
    phone?: string;
    email?: string;
    address?: {
      street?: string;
      number?: string;
      complement?: string;
      neighborhood?: string;
      city?: string;
      state?: string;
      zipCode?: string;
    };
    bloodType?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
    guardian?: {
      name: string;
      cpf: string;
      relationship: string;
      phone: string;
      email?: string;
    };
  };
  export type Response = Patient;
}

export interface ICreatePatientService {
  execute(params: ICreatePatientService.Params): Promise<ICreatePatientService.Response>;
}
