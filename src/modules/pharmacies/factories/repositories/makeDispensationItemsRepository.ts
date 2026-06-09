import { IDispensationItemsRepository, DispensationItemsRepository } from '@/modules/pharmacies/repositories';

export function makeDispensationItemsRepository(): IDispensationItemsRepository {
  return new DispensationItemsRepository();
}
