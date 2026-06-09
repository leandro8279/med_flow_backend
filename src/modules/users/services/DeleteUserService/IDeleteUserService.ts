export namespace IDeleteUserService {
  export type Params = {
    id: string;
  };
  export type Response = void;
}

export interface IDeleteUserService {
  execute(params: IDeleteUserService.Params): Promise<IDeleteUserService.Response>;
}
