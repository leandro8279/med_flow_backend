import { makeBedsRepository } from '@/modules/hospitalizations/factories/repositories';
import { ListBedService, IListBedService } from '@/modules/hospitalizations/services/ListBedService';

export function makeListBedService(): IListBedService {
  return new ListBedService(makeBedsRepository());
}
