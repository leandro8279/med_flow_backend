import { Supplier } from '@/modules/suppliers/entities/Supplier';

export namespace ICreateSupplierService {
  export type Params = {
    name: string;
    cnpj: string;
    phone?: string;
    email?: string;
    address?: Record<string, any>;
  };
  export type Response = Supplier;
}

export interface ICreateSupplierService {
  execute(params: ICreateSupplierService.Params): Promise<ICreateSupplierService.Response>;
}
