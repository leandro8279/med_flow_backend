import { Role } from '@/modules/users/entities/User';

export namespace IGetTimelinePatientService {
  export type Params = {
    role: Role;
    page: number;
    limit: number;
    types: string;
    userId: string;
    patientId: string;
  };
  export type Response = {
    total: number;
    results: TimelineEvent[];
  };

  export type TimelineEvent = { type: string; date: Date; summary: string; data: unknown };
}

export interface IGetTimelinePatientService {
  execute(params: IGetTimelinePatientService.Params): Promise<IGetTimelinePatientService.Response>;
}
