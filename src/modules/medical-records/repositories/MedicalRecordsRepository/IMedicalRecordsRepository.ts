import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';

export interface IMedicalRecordsRepository {
  create(params: IMedicalRecordsRepository.Params): Promise<IMedicalRecordsRepository.Result>;
  findById(id: string): Promise<IMedicalRecordsRepository.Result | null>;
  findByPatientId(patientId: string): Promise<IMedicalRecordsRepository.Result | null>;
  listByPatientId(patientId: string): Promise<IMedicalRecordsRepository.Result[]>;
  list(
    params: IMedicalRecordsRepository.ListParams,
  ): Promise<{ items: IMedicalRecordsRepository.Result[]; total: number }>;
  update(id: string, params: IMedicalRecordsRepository.UpdateParams): Promise<IMedicalRecordsRepository.Result>;
  delete(id: string): Promise<void>;
}

export namespace IMedicalRecordsRepository {
  export type Params = {
    patientId: string;
  };

  export type ListParams = {
    page: number;
    limit: number;
  };

  export type Result = MedicalRecord;

  export type UpdateParams = Partial<MedicalRecord>;
}
