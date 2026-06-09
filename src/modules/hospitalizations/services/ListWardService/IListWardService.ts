import { Ward } from '@/modules/hospitalizations/entities/Ward';

export namespace IListWardService {
  export type Response = (Ward & {
    bedSummary: {
      total: number;
      available: number;
      occupied: number;
      cleaning: number;
      maintenance: number;
    };
  })[];
}

export interface IListWardService {
  execute(): Promise<IListWardService.Response>;
}
