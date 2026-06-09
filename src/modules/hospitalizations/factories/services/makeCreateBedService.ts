import { makeBedsRepository, makeWardsRepository } from '@/modules/hospitalizations/factories/repositories';
import { CreateBedService, ICreateBedService } from '@/modules/hospitalizations/services/CreateBedService';

export function makeCreateBedService(): ICreateBedService {
  return new CreateBedService(makeBedsRepository(), makeWardsRepository());
}
