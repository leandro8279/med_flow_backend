import { Gender, Patient } from '@/modules/patients/entities/Patient';

export interface IPatientsRepository {
  getNextSequential(year: number): Promise<number>;
  findByCPF(cpf: string): Promise<IPatientsRepository.Result | null>;
  findById(id: string, relations?: Record<string, boolean>): Promise<IPatientsRepository.Result | null>;
  findByUserId(userId: string): Promise<IPatientsRepository.Result | null>;
  create(params: IPatientsRepository.CreateParams): Promise<IPatientsRepository.Result>;
  update(id: string, params: IPatientsRepository.UpdateParams): Promise<IPatientsRepository.Result>;
  list(params: IPatientsRepository.ListParams): Promise<{ patients: IPatientsRepository.Result[]; total: number }>;
  delete(id: string, userId: string): Promise<void>;
}

export namespace IPatientsRepository {
  export type CreateParams = {
    name: string;
    cpf: string;
    phone?: string;
    email: string;
    gender: Gender;
    birthDate: Date;
    address?: Record<string, unknown> | undefined;
    bloodType?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
    medicalRecordNumber: string;
  };

  export type ListParams = {
    page: number;
    limit: number;
    search?: string;
    isActive?: boolean;
  };

  export type Result = Patient;

  export type UpdateParams = Partial<Patient>;
}
