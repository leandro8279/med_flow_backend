import { WaitListEntry } from '@/modules/appointments/entities/WaitListEntry';

export interface IWaitListEntriesRepository {
  create(params: IWaitListEntriesRepository.Params): Promise<IWaitListEntriesRepository.Result>;
  findById(id: string): Promise<IWaitListEntriesRepository.Result | null>;
  listByDoctorId(doctorId: string): Promise<IWaitListEntriesRepository.Result[]>;
}

export namespace IWaitListEntriesRepository {
  export type Params = {
    // TODO: definir os parâmetros de criação
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = WaitListEntry;

  export type UpdateParams = Partial<WaitListEntry>;
}
