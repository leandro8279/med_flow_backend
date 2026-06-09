import { Guardian } from '@/modules/patients/entities/Guardian';

export interface IGuardiansRepository {
  create(params: IGuardiansRepository.CreateParams): Promise<IGuardiansRepository.Result>;
}

export namespace IGuardiansRepository {
  export type CreateParams = Omit<Guardian, 'id' | 'patient' | 'createdAt' | 'updatedAt'>;

  export type Result = Guardian;
}
