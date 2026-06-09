import { ISuppliersRepository } from '@/modules/suppliers/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IUpdateSupplierService } from './IUpdateSupplierService';

export class UpdateSupplierService implements IUpdateSupplierService {
  constructor(private readonly suppliersRepository: ISuppliersRepository) {}

  public async execute(params: IUpdateSupplierService.Params): Promise<IUpdateSupplierService.Response> {
    const supplier = await this.suppliersRepository.findById(params.id);

    if (!supplier) {
      throw new NotFoundError('SUPPLIER_NOT_FOUND', 'Fornecedor não encontrado');
    }

    return this.suppliersRepository.update(supplier.id, params);
  }
}
