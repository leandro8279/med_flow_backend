import { makeWardsRepository } from '@/modules/hospitalizations/factories/repositories';
import { ListWardService, IListWardService } from '@/modules/hospitalizations/services/ListWardService';

export function makeListWardService(): IListWardService {
  return new ListWardService(makeWardsRepository());
}
