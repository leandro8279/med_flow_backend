import { ISuppliersRepository } from '@/modules/suppliers/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IDeleteSupplierService } from './IDeleteSupplierService';

export class DeleteSupplierService implements IDeleteSupplierService {
  constructor(private readonly suppliersRepository: ISuppliersRepository) {}

  public async execute(params: IDeleteSupplierService.Params): Promise<IDeleteSupplierService.Response> {
    const supplier = await this.suppliersRepository.findById(params.id);

    if (!supplier) {
      throw new NotFoundError('SUPPLIER_NOT_FOUND', 'Fornecedor não encontrado');
    }

    return this.suppliersRepository.delete(supplier.id);
  }
}
