import { Patient } from '@/modules/patients/entities/Patient';

export namespace IUpdatePatientService {
  export type Params = {
    id: string;
    userId: string;
    name?: string;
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
  };
  export type Response = Patient;
}

export interface IUpdatePatientService {
  execute(params: IUpdatePatientService.Params): Promise<IUpdatePatientService.Response>;
}
