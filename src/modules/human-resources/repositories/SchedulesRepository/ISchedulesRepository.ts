import { Schedule, ScheduleType } from '@/modules/human-resources/entities/Schedule';

export interface ISchedulesRepository {
  create(params: ISchedulesRepository.Params): Promise<ISchedulesRepository.Result>;
  findById(id: string): Promise<ISchedulesRepository.Result | null>;
  list(params: ISchedulesRepository.ListParams): Promise<ISchedulesRepository.Result[]>;
  findByStaffId(staffId: string, date: Date): Promise<ISchedulesRepository.Result | null>;
}

export namespace ISchedulesRepository {
  export type Params = {
    staffId: string;
    date: string;
    startTime: string;
    endTime: string;
    type: ScheduleType;
  };

  export type ListParams = {
    date: Date;
    staffId: string;
  };
  export type Result = Schedule;

  export type UpdateParams = Partial<Schedule>;
}
