import { WaitListEntry } from '@/modules/appointments/entities/WaitListEntry';

export namespace IListWaitListEntryService {
  export type Params = {
    doctorId: string;
  };
  export type Response = WaitListEntry[];
}

export interface IListWaitListEntryService {
  execute(params: IListWaitListEntryService.Params): Promise<IListWaitListEntryService.Response>;
}
