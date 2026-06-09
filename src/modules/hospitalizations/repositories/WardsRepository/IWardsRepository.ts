import { Ward, WardType } from '@/modules/hospitalizations/entities/Ward';

export interface IWardsRepository {
  create(params: IWardsRepository.Params): Promise<IWardsRepository.Result>;
  findById(id: string): Promise<IWardsRepository.Result | null>;
  list(): Promise<IWardsRepository.Result[]>;
  update(id: string, params: IWardsRepository.UpdateParams): Promise<IWardsRepository.Result>;
  delete(id: string): Promise<void>;
}

export namespace IWardsRepository {
  export type Params = {
    name: string;
    type: WardType;
    floor?: number;
    building?: string;
  };

  export type Result = Ward;

  export type UpdateParams = Partial<Ward>;
}
