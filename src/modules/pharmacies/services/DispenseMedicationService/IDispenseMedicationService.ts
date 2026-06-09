export namespace IDispenseMedicationService {
  export type Params = {
    userId: string;
    prescriptionId: string;
    medicationId: string;
    patientId: string;
    quantity: number;
    batchId: string;
    secondCheckBy?: string;
  };
  export type Response = void;
}

export interface IDispenseMedicationService {
  execute(params: IDispenseMedicationService.Params): Promise<IDispenseMedicationService.Response>;
}
