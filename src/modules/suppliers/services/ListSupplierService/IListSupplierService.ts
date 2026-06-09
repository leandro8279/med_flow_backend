import { Supplier } from '@/modules/suppliers/entities/Supplier';

export namespace IListSupplierService {
  export type Params = {
    page: number;
    limit: number;
    search: string;
  };
  export type Response = {
    total: number;
    suppliers: Supplier[];
  };
}

export interface IListSupplierService {
  execute(params: IListSupplierService.Params): Promise<IListSupplierService.Response>;
}
