import { ListWaitListEntryController } from '@/modules/appointments/controllers/ListWaitListEntryController';
import { makeListWaitListEntryService } from '@/modules/appointments/factories/services';

import { ExpressControllerAdapter } from '@/shared/infra/http/adapters/ExpressControllerAdapter';

export function makeListWaitListEntryController() {
  const listWaitListEntryService = makeListWaitListEntryService();
  return ExpressControllerAdapter(new ListWaitListEntryController(listWaitListEntryService));
}
