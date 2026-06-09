export namespace IGetAuditLogSummaryService {
  export type Params = {
    from: Date;
    to: Date;
  };
  export type Response = {
    totalEvents: number;
    deniedEvents: number;
    byResource: any[];
    byAction: any[];
    topActors: any[];
  };
}

export interface IGetAuditLogSummaryService {
  execute(params: IGetAuditLogSummaryService.Params): Promise<IGetAuditLogSummaryService.Response>;
}
