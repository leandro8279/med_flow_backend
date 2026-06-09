import { makeSuppliersRepository } from '@/modules/suppliers/factories/repositories';
import { ListSupplierService, IListSupplierService } from '@/modules/suppliers/services/ListSupplierService';

export function makeListSupplierService(): IListSupplierService {
  return new ListSupplierService(makeSuppliersRepository());
}
