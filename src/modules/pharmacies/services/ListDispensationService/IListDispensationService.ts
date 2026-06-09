import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';

export namespace IListDispensationService {
  export type Params = {
    page: number;
    limit: number;
  };
  export type Response = {
    total: number;
    dispensations: Dispensation[];
  };
}

export interface IListDispensationService {
  execute(params: IListDispensationService.Params): Promise<IListDispensationService.Response>;
}
