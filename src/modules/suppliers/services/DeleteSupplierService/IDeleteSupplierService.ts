export namespace IDeleteSupplierService {
  export type Params = {
    id: string;
  };
  export type Response = void;
}

export interface IDeleteSupplierService {
  execute(params: IDeleteSupplierService.Params): Promise<IDeleteSupplierService.Response>;
}
