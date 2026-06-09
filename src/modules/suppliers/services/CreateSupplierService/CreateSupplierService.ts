import { ISuppliersRepository } from '@/modules/suppliers/repositories';

import { ConflictError } from '@/shared/errors/AppError';

import { ICreateSupplierService } from './ICreateSupplierService';

export class CreateSupplierService implements ICreateSupplierService {
  constructor(private readonly suppliersRepository: ISuppliersRepository) {}

  public async execute(params: ICreateSupplierService.Params): Promise<ICreateSupplierService.Response> {
    const cleanCNPJ = params.cnpj.replace(/\D/g, '');

    const existing = await this.suppliersRepository.findByCNPJ(cleanCNPJ);

    if (existing) {
      throw new ConflictError('SUPPLIER_CNPJ_CONFLICT', 'Já existe fornecedor com este CNPJ');
    }

    return this.suppliersRepository.create({ ...params, cnpj: cleanCNPJ });
  }
}
