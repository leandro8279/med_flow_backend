export namespace IAnonymizePatientService {
  export type Params = {
    userId: string;
    reason: string;
    patientId: string;
  };
  export type Response = void;
}

export interface IAnonymizePatientService {
  execute(params: IAnonymizePatientService.Params): Promise<IAnonymizePatientService.Response>;
}
