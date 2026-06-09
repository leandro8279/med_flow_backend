import { Supplier } from '@/modules/suppliers/entities/Supplier';

export namespace IUpdateSupplierService {
  export type Params = {
    id: string;
    name?: string;
    cnpj?: string;
    phone?: string;
    email?: string;
    address?: Record<string, unknown>;
  };
  export type Response = Supplier;
}

export interface IUpdateSupplierService {
  execute(params: IUpdateSupplierService.Params): Promise<IUpdateSupplierService.Response>;
}
