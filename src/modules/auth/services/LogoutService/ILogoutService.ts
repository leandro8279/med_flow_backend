export namespace ILogoutService {
  export type Params = {
    userId: string;
    refreshToken?: string;
  };
  export type Response = void;
}

export interface ILogoutService {
  execute(params: ILogoutService.Params): Promise<ILogoutService.Response>;
}
