import { GetSupplierByIdController } from '@/modules/suppliers/controllers/GetSupplierByIdController';
import { makeGetSupplierByIdService } from '@/modules/suppliers/factories/services/makeGetSupplierByIdService';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeGetSupplierByIdController() {
  const getSupplierByIdService = makeGetSupplierByIdService();
  return ExpressControllerAdapter(new GetSupplierByIdController(getSupplierByIdService));
}
