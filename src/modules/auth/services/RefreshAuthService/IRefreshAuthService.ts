export namespace IRefreshAuthService {
  export type Params = {
    ipAddress: string;
    userAgent: string;
    refreshToken: string;
  };
  export type Response = {
    expiresIn: number;
    accessToken: string;
    refreshToken: string;
  };
}

export interface IRefreshAuthService {
  execute(params: IRefreshAuthService.Params): Promise<IRefreshAuthService.Response>;
}
