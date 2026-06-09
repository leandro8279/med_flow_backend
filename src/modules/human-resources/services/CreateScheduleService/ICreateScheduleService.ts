import { Schedule, ScheduleType } from '@/modules/human-resources/entities/Schedule';

export namespace ICreateScheduleService {
  export type Params = {
    staffId: string;
    date: string;
    startTime: string;
    endTime: string;
    type: ScheduleType;
  };
  export type Response = Schedule;
}

export interface ICreateScheduleService {
  execute(params: ICreateScheduleService.Params): Promise<ICreateScheduleService.Response>;
}
