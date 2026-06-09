export namespace IDeletePatientService {
  export type Params = {
    id: string;
    userId: string;
  };
  export type Response = void;
}

export interface IDeletePatientService {
  execute(params: IDeletePatientService.Params): Promise<IDeletePatientService.Response>;
}
