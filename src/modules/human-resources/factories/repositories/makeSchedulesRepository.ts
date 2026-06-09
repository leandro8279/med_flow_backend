import { ISchedulesRepository, SchedulesRepository } from '@/modules/human-resources/repositories';

export function makeSchedulesRepository(): ISchedulesRepository {
  return new SchedulesRepository();
}
