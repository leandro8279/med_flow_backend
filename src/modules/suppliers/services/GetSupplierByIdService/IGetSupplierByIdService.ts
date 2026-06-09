import { Supplier } from '@/modules/suppliers/entities/Supplier';

export namespace IGetSupplierByIdService {
  export type Params = {
    supplierId: string;
  };

  export type Response = Supplier;
}

export interface IGetSupplierByIdService {
  execute(params: IGetSupplierByIdService.Params): Promise<IGetSupplierByIdService.Response>;
}
