import { CreateSupplierController } from '@/modules/suppliers/controllers/CreateSupplierController';
import { makeCreateSupplierService } from '@/modules/suppliers/factories/services/makeCreateSupplierService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeCreateSupplierController() {
  const createSupplierService = makeCreateSupplierService();
  return ExpressControllerAdapter(new CreateSupplierController(createSupplierService));
}
