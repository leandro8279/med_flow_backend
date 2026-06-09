import { makeSuppliersRepository } from '@/modules/suppliers/factories/repositories';
import { CreateSupplierService, ICreateSupplierService } from '@/modules/suppliers/services/CreateSupplierService';

export function makeCreateSupplierService(): ICreateSupplierService {
  return new CreateSupplierService(makeSuppliersRepository());
}
