import { ISuppliersRepository } from '@/modules/suppliers/repositories';

import { NotFoundError } from '@/shared/errors/AppError';

import { IGetSupplierByIdService } from './IGetSupplierByIdService';

export class GetSupplierByIdService implements IGetSupplierByIdService {
  constructor(private readonly suppliersRepository: ISuppliersRepository) {}

  public async execute(params: IGetSupplierByIdService.Params): Promise<IGetSupplierByIdService.Response> {
    const supplier = await this.suppliersRepository.findById(params.supplierId, { batches: true, medication: true });

    if (!supplier) {
      throw new NotFoundError('SUPPLIER_NOT_FOUND', 'Fornecedor não encontrado');
    }

    return supplier;
  }
}
