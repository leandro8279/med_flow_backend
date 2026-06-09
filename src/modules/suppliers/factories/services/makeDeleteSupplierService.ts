import { makeSuppliersRepository } from '@/modules/suppliers/factories/repositories';
import { DeleteSupplierService, IDeleteSupplierService } from '@/modules/suppliers/services/DeleteSupplierService';

export function makeDeleteSupplierService(): IDeleteSupplierService {
  return new DeleteSupplierService(makeSuppliersRepository());
}
