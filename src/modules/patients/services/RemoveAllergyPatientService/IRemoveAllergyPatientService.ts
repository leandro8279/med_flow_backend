export namespace IRemoveAllergyPatientService {
  export type Params = {
    patientId: string;
    allergyId: string;
  };
  export type Response = void;
}

export interface IRemoveAllergyPatientService {
  execute(params: IRemoveAllergyPatientService.Params): Promise<IRemoveAllergyPatientService.Response>;
}
