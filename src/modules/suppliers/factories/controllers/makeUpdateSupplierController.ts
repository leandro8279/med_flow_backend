import { UpdateSupplierController } from '@/modules/suppliers/controllers/UpdateSupplierController';
import { makeUpdateSupplierService } from '@/modules/suppliers/factories/services/makeUpdateSupplierService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeUpdateSupplierController() {
  const updateSupplierService = makeUpdateSupplierService();
  return ExpressControllerAdapter(new UpdateSupplierController(updateSupplierService));
}
