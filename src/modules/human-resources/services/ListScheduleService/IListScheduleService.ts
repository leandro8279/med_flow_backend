import { Schedule } from '@/modules/human-resources/entities/Schedule';

export namespace IListScheduleService {
  export type Params = {
    date: Date;
    staffId: string;
  };
  export type Response = Schedule[];
}

export interface IListScheduleService {
  execute(params: IListScheduleService.Params): Promise<IListScheduleService.Response>;
}
