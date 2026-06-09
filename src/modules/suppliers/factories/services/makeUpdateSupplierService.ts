import { makeSuppliersRepository } from '@/modules/suppliers/factories/repositories';
import { UpdateSupplierService, IUpdateSupplierService } from '@/modules/suppliers/services/UpdateSupplierService';

export function makeUpdateSupplierService(): IUpdateSupplierService {
  return new UpdateSupplierService(makeSuppliersRepository());
}
