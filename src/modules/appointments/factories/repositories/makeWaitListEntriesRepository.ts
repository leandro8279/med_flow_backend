import { IWaitListEntriesRepository, WaitListEntriesRepository } from '@/modules/appointments/repositories';

export function makeWaitListEntriesRepository(): IWaitListEntriesRepository {
  return new WaitListEntriesRepository();
}
