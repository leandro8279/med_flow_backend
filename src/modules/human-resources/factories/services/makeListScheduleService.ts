import { makeSchedulesRepository } from '@/modules/human-resources/factories/repositories';
import { ListScheduleService, IListScheduleService } from '@/modules/human-resources/services/ListScheduleService';

export function makeListScheduleService(): IListScheduleService {
  return new ListScheduleService(makeSchedulesRepository());
}
