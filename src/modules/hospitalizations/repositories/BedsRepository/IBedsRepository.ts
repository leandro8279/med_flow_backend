import { Bed, BedStatus, BedType } from '@/modules/hospitalizations/entities/Bed';

export interface IBedsRepository {
  create(params: IBedsRepository.Params): Promise<IBedsRepository.Result>;
  countAvailableICUBeds(): Promise<number>;
  findById(id: string): Promise<IBedsRepository.Result | null>;
  findByWartIdAndNumber(wardId: string, number: string): Promise<IBedsRepository.Result | null>;
  list(params: IBedsRepository.ListParams): Promise<IBedsRepository.Result[]>;
  update(id: string, params: IBedsRepository.UpdateParams): Promise<IBedsRepository.Result>;
}

export namespace IBedsRepository {
  export type Params = {
    wardId: string;
    number: string;
    type: BedType;
  };

  export type ListParams = {
    type: BedType;
    wardId: string;
    status: BedStatus;
  };

  export type Result = Bed;

  export type UpdateParams = Partial<Bed>;
}
