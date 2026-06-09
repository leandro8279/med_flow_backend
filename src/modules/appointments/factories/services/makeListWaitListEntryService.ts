import { makeWaitListEntriesRepository } from '@/modules/appointments/factories/repositories';
import {
  IListWaitListEntryService,
  ListWaitListEntryService,
} from '@/modules/appointments/services/ListWaitListEntryService';

export function makeListWaitListEntryService(): IListWaitListEntryService {
  return new ListWaitListEntryService(makeWaitListEntriesRepository());
}
