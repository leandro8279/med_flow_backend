import { EntryType, MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';

export interface IMedicalEntriesRepository {
  create(params: IMedicalEntriesRepository.CreateParams): Promise<IMedicalEntriesRepository.Result>;
  findById(id: string): Promise<IMedicalEntriesRepository.Result | null>;
  update(id: string, params: IMedicalEntriesRepository.UpdateParams): Promise<IMedicalEntriesRepository.Result | null>;
  listByMedicalRecordId(medicalRecordId: string): Promise<IMedicalEntriesRepository.Result[]>;
}

export namespace IMedicalEntriesRepository {
  export type CreateParams = {
    type: EntryType;
    cid10: string;
    authorId: string;
    content: string;
    medicalRecordId: string;
  };
  export type Result = MedicalEntry;

  export type UpdateParams = Partial<MedicalEntry>;
}
