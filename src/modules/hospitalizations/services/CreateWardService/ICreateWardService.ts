import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';

export namespace ICreateWardService {
  export type Params = {
    name: string;
    type: WardType;
    floor?: number;
    building?: string;
  };
  export type Response = Ward;
}

export interface ICreateWardService {
  execute(params: ICreateWardService.Params): Promise<ICreateWardService.Response>;
}
