import { ISuppliersRepository, SuppliersRepository } from '@/modules/suppliers/repositories';

export function makeSuppliersRepository(): ISuppliersRepository {
  return new SuppliersRepository();
}
