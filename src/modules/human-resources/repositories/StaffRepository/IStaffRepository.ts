import { Staff } from '@/modules/human-resources/entities/Staff';

export interface IStaffRepository {
  create(params: IStaffRepository.Params): Promise<IStaffRepository.Result>;
  findById(id: string): Promise<IStaffRepository.Result | null>;
  findByUserId(userId: string): Promise<IStaffRepository.Result | null>;
  list(): Promise<IStaffRepository.Result[]>;
}

export namespace IStaffRepository {
  export type Params = {
    // TODO: definir os parâmetros de criação
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = Staff;

  export type UpdateParams = Partial<Staff>;
}
