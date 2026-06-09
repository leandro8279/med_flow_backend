import { makeSuppliersRepository } from '@/modules/suppliers/factories/repositories';
import { GetSupplierByIdService, IGetSupplierByIdService } from '@/modules/suppliers/services/GetSupplierByIdService';

export function makeGetSupplierByIdService(): IGetSupplierByIdService {
  return new GetSupplierByIdService(makeSuppliersRepository());
}
