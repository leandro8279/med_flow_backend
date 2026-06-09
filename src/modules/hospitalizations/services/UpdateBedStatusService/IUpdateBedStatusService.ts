import { Bed, BedStatus } from '@/modules/hospitalizations/entities/Bed';

export namespace IUpdateBedStatusService {
  export type Params = {
    bedId: string;
    status: BedStatus;
  };
  export type Response = Bed;
}

export interface IUpdateBedStatusService {
  execute(params: IUpdateBedStatusService.Params): Promise<IUpdateBedStatusService.Response>;
}
