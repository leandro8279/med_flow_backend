import { makeDispensationsRepository } from '@/modules/pharmacies/factories/repositories';
import { ListDispensationService, IListDispensationService } from '@/modules/pharmacies/services/ListDispensationService';

export function makeListDispensationService(): IListDispensationService {
  return new ListDispensationService(makeDispensationsRepository());
}
