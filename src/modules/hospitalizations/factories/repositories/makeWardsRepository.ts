import { IWardsRepository, WardsRepository } from '@/modules/hospitalizations/repositories';

export function makeWardsRepository(): IWardsRepository {
  return new WardsRepository();
}
