export namespace IReturnDispensedMedicationService {
  export type Params = {
    userId: string;
    reason: string;
    quantity: number;
    dispensationId: string;
    destination: 'DISCARD' | 'RESTOCK';
  };
  export type Response = void;
}

export interface IReturnDispensedMedicationService {
  execute(params: IReturnDispensedMedicationService.Params): Promise<IReturnDispensedMedicationService.Response>;
}
