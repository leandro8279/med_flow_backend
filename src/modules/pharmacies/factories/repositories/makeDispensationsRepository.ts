import { DispensationsRepository, IDispensationsRepository } from '@/modules/pharmacies/repositories';

export function makeDispensationsRepository(): IDispensationsRepository {
  return new DispensationsRepository();
}
