import { Prescription } from '@/modules/medical-records/entities/Prescription';

export interface IPrescriptionsRepository {
  create(params: IPrescriptionsRepository.Params): Promise<IPrescriptionsRepository.Result>;
  findById(id: string): Promise<IPrescriptionsRepository.Result | null>;
  listByPatientId(patientId: string): Promise<IPrescriptionsRepository.Result[]>;
  listByMedicalRecordId(medicalRecordId: string): Promise<IPrescriptionsRepository.Result[]>;
}

export namespace IPrescriptionsRepository {
  export type Params = {
    cid10: string;
    notes?: string;
    validUntil?: Date;
    prescriberId: string;
    isControlled: boolean;
    medicalRecordId: string;
  };

  export type Result = Prescription;
}
