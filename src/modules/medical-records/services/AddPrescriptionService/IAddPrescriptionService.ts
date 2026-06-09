import { Prescription } from '@/modules/medical-records/entities/Prescription';

export namespace IAddPrescriptionService {
  export type Params = {
    cid10: string;
    userId: string;
    medicalRecordId: string;
    isControlled: boolean;
    items: {
      medicationId: string;
      dosage: string;
      frequency: string;
      quantity: number;
      duration?: string;
      instructions?: string;
    }[];
    validUntil?: string;
    notes?: string;
  };
  export type Response = Prescription;
}

export interface IAddPrescriptionService {
  execute(params: IAddPrescriptionService.Params): Promise<IAddPrescriptionService.Response>;
}
