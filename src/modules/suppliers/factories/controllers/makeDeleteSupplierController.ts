import { DeleteSupplierController } from '@/modules/suppliers/controllers/DeleteSupplierController';
import { makeDeleteSupplierService } from '@/modules/suppliers/factories/services/makeDeleteSupplierService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeDeleteSupplierController() {
  const deleteSupplierService = makeDeleteSupplierService();
  return ExpressControllerAdapter(new DeleteSupplierController(deleteSupplierService));
}
