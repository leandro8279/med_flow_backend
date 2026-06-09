import { Bed, BedType } from '@/modules/hospitalizations/entities/Bed';

export namespace ICreateBedService {
  export type Params = {
    wardId: string;
    number: string;
    type: BedType;
  };
  export type Response = Bed;
}

export interface ICreateBedService {
  execute(params: ICreateBedService.Params): Promise<ICreateBedService.Response>;
}
