import { ISuppliersRepository } from '@/modules/suppliers/repositories';

import { IListSupplierService } from './IListSupplierService';

export class ListSupplierService implements IListSupplierService {
  constructor(private readonly suppliersRepository: ISuppliersRepository) {}

  public async execute(params: IListSupplierService.Params): Promise<IListSupplierService.Response> {
    return this.suppliersRepository.list(params);
  }
}
