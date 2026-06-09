import { IBedsRepository, BedsRepository } from '@/modules/hospitalizations/repositories';

export function makeBedsRepository(): IBedsRepository {
  return new BedsRepository();
}
