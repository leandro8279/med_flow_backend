import {
  makeCreateSupplierController,
  makeDeleteSupplierController,
  makeGetSupplierByIdController,
  makeListSupplierController,
  makeUpdateSupplierController,
} from '@/modules/suppliers/factories/controllers';
import { createSupplierSchema, updateSupplierSchema } from '@/modules/suppliers/schemas';

import { authenticate, authorize, validate } from '@/shared/infra/http/middlewares';

import { Router } from 'express';

const router = Router();
router.use(authenticate, authorize('ADMIN', 'PHARMACIST'));

router.get('/', makeListSupplierController());
router.post('/', validate(createSupplierSchema), makeCreateSupplierController());
router.get('/:id', makeGetSupplierByIdController());
router.patch('/:id', validate(updateSupplierSchema), makeUpdateSupplierController());
router.delete('/:id', authorize('ADMIN'), makeDeleteSupplierController());

export const suppliersRouter = router;
