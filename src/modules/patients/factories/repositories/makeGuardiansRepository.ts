import { GuardiansRepository, IGuardiansRepository } from '@/modules/patients/repositories/GuardiansRepository';

export function makeGuardiansRepository(): IGuardiansRepository {
  return new GuardiansRepository();
}
