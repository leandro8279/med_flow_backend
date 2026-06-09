import { Staff } from '@/modules/human-resources/entities/Staff';

export namespace IListStaffService {
  export type Response = Staff[];
}

export interface IListStaffService {
  execute(): Promise<IListStaffService.Response>;
}
