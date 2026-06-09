import { makeWardsRepository } from '@/modules/hospitalizations/factories/repositories';
import { CreateWardService, ICreateWardService } from '@/modules/hospitalizations/services/CreateWardService';

export function makeCreateWardService(): ICreateWardService {
  return new CreateWardService(makeWardsRepository());
}
