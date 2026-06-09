import { Supplier } from '@/modules/suppliers/entities/Supplier';

export interface ISuppliersRepository {
  create(params: ISuppliersRepository.Params): Promise<ISuppliersRepository.Result>;
  findById(id: string, relations?: Record<string, unknown>): Promise<ISuppliersRepository.Result | null>;
  findByCNPJ(cnpj: string): Promise<ISuppliersRepository.Result | null>;
  list(params: ISuppliersRepository.ListParams): Promise<ISuppliersRepository.ListResult>;
  update(id: string, params: ISuppliersRepository.UpdateParams): Promise<ISuppliersRepository.Result>;
  delete(id: string): Promise<void>;
}

export namespace ISuppliersRepository {
  export type Params = {
    name: string;
    cnpj: string;
    phone?: string;
    email?: string;
    address?: Record<string, any>;
  };

  export type ListParams = {
    page: number;
    limit: number;
    search: string;
  };

  export type Result = Supplier;
  export type ListResult = {
    total: number;
    suppliers: Supplier[];
  };

  export type UpdateParams = Partial<Supplier>;
}
