import { ListSupplierController } from '@/modules/suppliers/controllers/ListSupplierController';
import { makeListSupplierService } from '@/modules/suppliers/factories/services/makeListSupplierService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListSupplierController() {
  const listSupplierService = makeListSupplierService();
  return ExpressControllerAdapter(new ListSupplierController(listSupplierService));
}
