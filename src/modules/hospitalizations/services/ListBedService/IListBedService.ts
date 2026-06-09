import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';

export namespace IListBedService {
  export type Params = {
    type: BedType;
    wardId: string;
    status: BedStatus;
  };
  export type Response = Bed[];
}

export interface IListBedService {
  execute(params: IListBedService.Params): Promise<IListBedService.Response>;
}
